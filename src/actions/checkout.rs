use std::collections::BTreeMap;

use laravel::db;
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::validation::invalid;

use crate::models::{
    InventoryMovement, InventoryMovementType, Payment, PaymentMethod, Product, StoreSetting, Transaction,
    TransactionItem,
};

#[laravel::input]
pub struct CheckoutLine {
    #[validate(required, exists(Product::id))]
    pub product_id: u64,
    #[validate(required, min_value(1), max_value(2147483647))]
    pub quantity: u32,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CheckoutInput {
    #[validate(required, min_items(1), max_items(100))]
    pub lines: Vec<CheckoutLine>,
    #[validate(required, min_value(0))]
    pub discount: Decimal,
    pub payment_method: PaymentMethod,
    #[validate(min_value(0))]
    pub cash_received: Option<Decimal>,
    #[validate(required, min_length(1), max_length(100))]
    pub idempotency_key: String,
}

pub async fn checkout(input: CheckoutInput, cashier_id: u64) -> laravel::Result<Transaction> {
    let idempotency_key = input.idempotency_key.clone();
    let result = db::transaction(async |_| {
        if let Some(transaction) = Transaction::query()
            .filter(Transaction::idempotency_key.eq(&input.idempotency_key))
            .first()
            .await?
        {
            return Ok(transaction);
        }

        let mut quantities = BTreeMap::<u64, i64>::new();
        for line in &input.lines {
            let quantity = quantities.entry(line.product_id).or_default();
            *quantity = quantity
                .checked_add(i64::from(line.quantity))
                .ok_or_else(|| laravel::abort(422))?;
        }

        let mut locked_products = Vec::with_capacity(quantities.len());
        for (product_id, quantity) in quantities {
            let product = Product::query()
                .filter(Product::id.eq(product_id))
                .lock_for_update()
                .first()
                .await?
                .ok_or_else(|| laravel::abort(404))?;

            if !product.is_active {
                invalid!(lines => "One or more products are no longer available.");
            }

            if product.stock_quantity < quantity {
                invalid!(lines => "There is not enough stock for one or more products.");
            }

            let previous_stock = product.stock_quantity;
            let new_stock = previous_stock - quantity;
            locked_products.push((product, quantity, previous_stock, new_stock));
        }

        let settings = StoreSetting::query()
            .order_by(StoreSetting::id.asc())
            .first()
            .await?
            .ok_or_else(|| laravel::abort(500))?;
        let mut subtotal = Decimal::from(0);
        for (product, quantity, _, _) in &locked_products {
            subtotal = &subtotal + &(&product.selling_price * Decimal::from(*quantity));
        }

        if input.discount > subtotal {
            invalid!(discount => "Discount cannot be greater than the subtotal.");
        }

        let taxable = &subtotal - &input.discount;
        let tax_amount = ((&taxable * &settings.tax_percentage) / Decimal::from(100))
            .round(0)
            .with_scale(2);
        let total = &taxable + &tax_amount;

        let (cash_received, change_amount) = match input.payment_method {
            PaymentMethod::Cash => {
                let Some(received) = input.cash_received.as_ref() else {
                    invalid!(cash_received => "Enter the amount of cash received.");
                };
                if received < &total {
                    invalid!(cash_received => "Cash received must cover the total.");
                }
                (Some(received.clone()), received - &total)
            }
            _ => {
                if input.cash_received.is_some() {
                    invalid!(cash_received => "Cash received is only allowed for cash payments.");
                }
                (None, Decimal::from(0))
            }
        };

        let transaction = create!(Transaction {
            cashier_id,
            transaction_number: None,
            idempotency_key: input.idempotency_key.clone(),
            subtotal,
            discount_amount: input.discount.clone(),
            tax_amount,
            total: total.clone(),
        })
        .await?;
        let mut transaction = transaction;
        let transaction_number = format!("TRX-{:08}", transaction.id);
        update!(transaction {
            transaction_number: Some(transaction_number.clone())
        })
        .await?;

        for (mut product, quantity, previous_stock, new_stock) in locked_products {
            create!(TransactionItem {
                transaction_id: transaction.id,
                product_id: product.id,
                product_name: product.name.clone(),
                sku_snapshot: product.sku.clone(),
                unit: product.unit.clone(),
                unit_price: product.selling_price.clone(),
                unit_cost: product.purchase_price.clone(),
                quantity,
                subtotal: &product.selling_price * Decimal::from(quantity),
            })
            .await?;

            update!(product {
                stock_quantity: new_stock
            })
            .await?;

            create!(InventoryMovement {
                product_id: product.id,
                user_id: cashier_id,
                movement_type: InventoryMovementType::Sale,
                quantity,
                previous_stock,
                new_stock,
                notes: Some(transaction_number.clone()),
            })
            .await?;
        }

        create!(Payment {
            transaction_id: transaction.id,
            payment_method: input.payment_method,
            amount: total,
            cash_received,
            change_amount,
        })
        .await?;

        Ok(transaction)
    })
    .await;

    match result {
        Ok(transaction) => Ok(transaction),
        Err(error) => {
            if let Some(transaction) = Transaction::query()
                .filter(Transaction::idempotency_key.eq(idempotency_key))
                .first()
                .await?
            {
                Ok(transaction)
            } else {
                Err(error)
            }
        }
    }
}
