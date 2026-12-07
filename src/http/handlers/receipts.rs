use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Payment, PaymentMethod, StoreSetting, Transaction, TransactionItem, User};

#[derive(Serialize)]
struct ReceiptTransaction {
    transaction_number: String,
    subtotal: laravel::numeric::Decimal,
    discount_amount: laravel::numeric::Decimal,
    tax_amount: laravel::numeric::Decimal,
    total: laravel::numeric::Decimal,
    created_at: Timestamp,
}

#[derive(Serialize)]
struct ReceiptItem {
    product_name: String,
    sku_snapshot: Option<String>,
    unit: String,
    unit_price: laravel::numeric::Decimal,
    quantity: i64,
    subtotal: laravel::numeric::Decimal,
}

#[derive(Serialize)]
struct ReceiptPayment {
    payment_method: PaymentMethod,
    amount: laravel::numeric::Decimal,
    cash_received: Option<laravel::numeric::Decimal>,
    change_amount: laravel::numeric::Decimal,
}

#[derive(Serialize)]
struct ReceiptCashier {
    name: String,
}

#[derive(Serialize)]
struct ReceiptStore {
    store_name: String,
    store_address: String,
    store_phone: Option<String>,
    receipt_width: i64,
}

pub async fn show(user: Authenticated<User>, Params(transaction_id): Params<u64>) -> laravel::Result<Page> {
    let transaction = Transaction::find_or_fail(transaction_id).await?;
    if !user.role.is_admin() && transaction.cashier_id != user.id {
        return Err(laravel::abort(404));
    }

    let transaction_number = transaction
        .transaction_number
        .clone()
        .ok_or_else(|| laravel::abort(500))?;
    let items = TransactionItem::query()
        .filter(TransactionItem::transaction_id.eq(transaction.id))
        .order_by(TransactionItem::id.asc())
        .get()
        .await?
        .into_iter()
        .map(|item| ReceiptItem {
            product_name: item.product_name,
            sku_snapshot: item.sku_snapshot,
            unit: item.unit,
            unit_price: item.unit_price,
            quantity: item.quantity,
            subtotal: item.subtotal,
        })
        .collect::<Vec<_>>();
    let payment = Payment::query()
        .filter(Payment::transaction_id.eq(transaction.id))
        .first()
        .await?
        .ok_or_else(|| laravel::abort(500))?;
    let cashier = User::find_or_fail(transaction.cashier_id).await?;
    let settings = StoreSetting::query()
        .order_by(StoreSetting::id.asc())
        .first()
        .await?
        .ok_or_else(|| laravel::abort(500))?;

    let transaction = ReceiptTransaction {
        transaction_number,
        subtotal: transaction.subtotal,
        discount_amount: transaction.discount_amount,
        tax_amount: transaction.tax_amount,
        total: transaction.total,
        created_at: transaction.created_at,
    };
    let payment = ReceiptPayment {
        payment_method: payment.payment_method,
        amount: payment.amount,
        cash_received: payment.cash_received,
        change_amount: payment.change_amount,
    };
    let cashier = ReceiptCashier { name: cashier.name };
    let settings = ReceiptStore {
        store_name: settings.store_name,
        store_address: settings.store_address,
        store_phone: settings.store_phone,
        receipt_width: settings.receipt_width,
    };

    Ok(inertia::render(
        "Transactions/Receipt",
        props! { transaction, items, payment, cashier, settings },
    ))
}
