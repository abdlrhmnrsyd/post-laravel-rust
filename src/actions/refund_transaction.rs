use laravel::db;
use laravel::model::{create, update};
use laravel::validation::invalid;

use crate::models::{
    InventoryMovement, InventoryMovementType, Product, Refund, Transaction, TransactionItem, TransactionStatus,
};

pub async fn refund_transaction(transaction_id: u64, admin_id: u64, reason: String) -> laravel::Result<Refund> {
    if reason.trim().is_empty() {
        invalid!(reason => "Provide a reason for the refund.");
    }

    db::transaction(async |_| {
        let mut transaction = Transaction::query()
            .filter(Transaction::id.eq(transaction_id))
            .lock_for_update()
            .first()
            .await?
            .ok_or_else(|| laravel::abort(404))?;
        if transaction.status == TransactionStatus::Refunded {
            invalid!(reason => "This transaction has already been refunded.");
        }

        let items = TransactionItem::query()
            .filter(TransactionItem::transaction_id.eq(transaction.id))
            .order_by(TransactionItem::product_id.asc())
            .order_by(TransactionItem::id.asc())
            .get()
            .await?;
        if items.is_empty() {
            return Err(laravel::abort(500));
        }

        for item in &items {
            let mut product = Product::query()
                .filter(Product::id.eq(item.product_id))
                .lock_for_update()
                .first()
                .await?
                .ok_or_else(|| laravel::abort(500))?;
            let previous_stock = product.stock_quantity;
            let Some(new_stock) = previous_stock.checked_add(item.quantity) else {
                invalid!(reason => "The refund would exceed the product stock limit.");
            };
            if new_stock > i64::from(i32::MAX) {
                invalid!(reason => "The refund would exceed the product stock limit.");
            }

            update!(product {
                stock_quantity: new_stock
            })
            .await?;
            create!(InventoryMovement {
                product_id: product.id,
                user_id: admin_id,
                movement_type: InventoryMovementType::Refund,
                quantity: item.quantity,
                previous_stock,
                new_stock,
                notes: Some(format!("Refund for transaction {}", transaction.id)),
            })
            .await?;
        }

        let refund = create!(Refund {
            transaction_id: transaction.id,
            admin_id,
            reason: reason.trim(),
            amount: transaction.total.clone(),
        })
        .await?;
        update!(transaction {
            status: TransactionStatus::Refunded
        })
        .await?;

        Ok(refund)
    })
    .await
}
