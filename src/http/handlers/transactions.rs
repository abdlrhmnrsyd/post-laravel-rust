use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::{Timestamp, civil::Date};
use laravel::validation::invalid;
use serde::Serialize;

use crate::actions::refund_transaction;
use crate::models::{
    Payment, PaymentMethod, Refund, Transaction, TransactionItem, TransactionStatus, User, UserPolicy,
};

#[laravel::query]
pub struct TransactionFilters {
    pub search: Option<String>,
    pub status: Option<TransactionStatus>,
    pub payment_method: Option<PaymentMethod>,
    pub from_date: Option<Date>,
    pub to_date: Option<Date>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TransactionFilterProps {
    search: Option<String>,
    status: Option<TransactionStatus>,
    payment_method: Option<PaymentMethod>,
    from_date: Option<Date>,
    to_date: Option<Date>,
}

#[derive(Serialize)]
struct TransactionRow {
    id: u64,
    transaction_number: Option<String>,
    cashier_id: u64,
    status: TransactionStatus,
    subtotal: Decimal,
    discount_amount: Decimal,
    tax_amount: Decimal,
    total: Decimal,
    created_at: Timestamp,
}

#[derive(Serialize)]
struct TransactionDetails {
    id: u64,
    transaction_number: Option<String>,
    status: TransactionStatus,
    subtotal: Decimal,
    discount_amount: Decimal,
    tax_amount: Decimal,
    total: Decimal,
    created_at: Timestamp,
}

#[derive(Serialize)]
struct TransactionItemDetails {
    product_name: String,
    sku_snapshot: Option<String>,
    unit: String,
    unit_price: Decimal,
    quantity: i64,
    subtotal: Decimal,
}

#[derive(Serialize)]
struct PaymentDetails {
    payment_method: PaymentMethod,
    amount: Decimal,
    cash_received: Option<Decimal>,
    change_amount: Decimal,
}

#[derive(Serialize)]
struct CashierDetails {
    id: u64,
    name: String,
}

#[derive(Serialize)]
struct RefundDetails {
    reason: String,
    amount: Decimal,
    created_at: Timestamp,
    admin_name: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct RefundInput {
    #[validate(required, min_length(3), max_length(500))]
    pub reason: String,
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<TransactionFilters>) -> laravel::Result<Page> {
    if filters
        .from_date
        .zip(filters.to_date)
        .is_some_and(|(from, to)| from > to)
    {
        invalid!(from_date => "The start date must be on or before the end date.");
    }

    let mut query = Transaction::query()
        .order_by(Transaction::created_at.desc())
        .order_by(Transaction::id.desc());
    if !user.role.is_admin() {
        query = query.filter(Transaction::cashier_id.eq(user.id));
    }
    if let Some(search) = filters.search.as_deref() {
        query = query.filter(Transaction::transaction_number.contains(search));
    }
    if let Some(status) = filters.status {
        query = query.filter(Transaction::status.eq(status));
    }
    if let Some(method) = filters.payment_method {
        let transaction_ids = Payment::query()
            .filter(Payment::payment_method.eq(method))
            .get()
            .await?
            .into_iter()
            .map(|payment| payment.transaction_id)
            .collect::<Vec<_>>();
        query = query.filter(Transaction::id.is_in(transaction_ids));
    }
    if let Some(from_date) = filters.from_date {
        let start = from_date.at(0, 0, 0, 0).in_tz("Asia/Jakarta")?.timestamp();
        query = query.filter(Transaction::created_at.ge(start));
    }
    if let Some(to_date) = filters.to_date {
        let end = to_date.plus(1.days()).at(0, 0, 0, 0).in_tz("Asia/Jakarta")?.timestamp();
        query = query.filter(Transaction::created_at.lt(end));
    }

    let transactions = query.paginate(20).await?.with_query_string();
    let cashier_ids = transactions
        .items()
        .iter()
        .map(|transaction| transaction.cashier_id)
        .collect::<Vec<_>>();
    let cashier_names = User::query()
        .filter(User::id.is_in(cashier_ids))
        .get()
        .await?
        .into_iter()
        .map(|cashier| (cashier.id, cashier.name))
        .collect::<HashMap<_, _>>();
    let transactions = transactions.map(|transaction| TransactionRow {
        id: transaction.id,
        transaction_number: transaction.transaction_number,
        cashier_id: transaction.cashier_id,
        status: transaction.status,
        subtotal: transaction.subtotal,
        discount_amount: transaction.discount_amount,
        tax_amount: transaction.tax_amount,
        total: transaction.total,
        created_at: transaction.created_at,
    });
    let filters = TransactionFilterProps {
        search: filters.search,
        status: filters.status,
        payment_method: filters.payment_method,
        from_date: filters.from_date,
        to_date: filters.to_date,
    };

    Ok(inertia::render(
        "Transactions/Index",
        props! {
            transactions,
            cashier_names => cashier_names,
            filters,
            is_admin => user.role.is_admin(),
        },
    ))
}

pub async fn show(user: Authenticated<User>, Params(transaction_id): Params<u64>) -> laravel::Result<Page> {
    let transaction = Transaction::find_or_fail(transaction_id).await?;
    if !user.role.is_admin() && transaction.cashier_id != user.id {
        return Err(laravel::abort(404));
    }

    let items = TransactionItem::query()
        .filter(TransactionItem::transaction_id.eq(transaction.id))
        .order_by(TransactionItem::id.asc())
        .get()
        .await?
        .into_iter()
        .map(|item| TransactionItemDetails {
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
    let refund = Refund::query()
        .filter(Refund::transaction_id.eq(transaction.id))
        .first()
        .await?;
    let refund = if let Some(refund) = refund {
        let admin = User::find_or_fail(refund.admin_id).await?;
        Some(RefundDetails {
            reason: refund.reason,
            amount: refund.amount,
            created_at: refund.created_at,
            admin_name: admin.name,
        })
    } else {
        None
    };
    let transaction = TransactionDetails {
        id: transaction.id,
        transaction_number: transaction.transaction_number,
        status: transaction.status,
        subtotal: transaction.subtotal,
        discount_amount: transaction.discount_amount,
        tax_amount: transaction.tax_amount,
        total: transaction.total,
        created_at: transaction.created_at,
    };
    let payment = PaymentDetails {
        payment_method: payment.payment_method,
        amount: payment.amount,
        cash_received: payment.cash_received,
        change_amount: payment.change_amount,
    };
    let cashier = CashierDetails {
        id: cashier.id,
        name: cashier.name,
    };

    Ok(inertia::render(
        "Transactions/Show",
        props! {
            transaction,
            items,
            payment,
            cashier,
            refund,
            is_admin => user.role.is_admin(),
        },
    ))
}

pub async fn refund(
    user: Authenticated<User>,
    Params(transaction_id): Params<u64>,
    Valid(input): Valid<RefundInput>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    refund_transaction::refund_transaction(transaction_id, user.id, input.reason).await?;

    Ok(Redirect::to(format!("/transactions/{transaction_id}")))
}
