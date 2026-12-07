use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};

use crate::models::{PaymentMethod, TransactionStatus, User, UserPolicy};

#[derive(Clone, Copy, Default, Deserialize, Serialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ReportPeriod {
    Day,
    Week,
    #[default]
    Month,
    Custom,
}

#[laravel::query]
pub struct ReportFilters {
    #[default]
    pub period: ReportPeriod,
    pub from_date: Option<Date>,
    pub to_date: Option<Date>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ReportFilterProps {
    period: ReportPeriod,
    from_date: String,
    to_date: String,
}

#[derive(Serialize)]
struct ReportSummary {
    gross_revenue: Decimal,
    discounts: Decimal,
    tax_collected: Decimal,
    refunds: Decimal,
    refunded_tax: Decimal,
    net_revenue: Decimal,
    net_tax: Decimal,
    estimated_gross_profit: Decimal,
    transaction_count: u64,
    items_sold: i64,
    low_stock_count: i64,
}

#[derive(Serialize, db::FromRow)]
struct BestSeller {
    product_name: String,
    sku_snapshot: Option<String>,
    quantity_sold: i64,
    revenue: Decimal,
}

#[derive(Serialize, db::FromRow)]
struct PaymentTotal {
    payment_method: PaymentMethod,
    amount: Decimal,
    transaction_count: i64,
}

#[derive(Serialize)]
struct DailyActivity {
    date: String,
    sales: Decimal,
    refunds: Decimal,
    transaction_count: u64,
}

#[derive(Serialize)]
pub struct ReportData {
    summary: ReportSummary,
    best_sellers: Vec<BestSeller>,
    payment_breakdown: Vec<PaymentTotal>,
    daily_activity: Vec<DailyActivity>,
}

#[derive(db::FromRow)]
struct DecimalTotal {
    total: Decimal,
}

#[derive(db::FromRow)]
struct IntegerTotal {
    total: i64,
}

#[derive(db::FromRow)]
struct CountTotal {
    total: i64,
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<ReportFilters>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let (data, filters) = report(&filters).await?;
    Ok(inertia::render("Reports/Index", props! { data, filters }))
}

pub async fn export(user: Authenticated<User>, Query(filters): Query<ReportFilters>) -> laravel::Result<Response> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let (data, filters) = report(&filters).await?;
    let csv = report_csv(&data, &filters);

    Ok(csv
        .into_response()
        .with_header("content-type", "text/csv; charset=utf-8")
        .with_header("content-disposition", "attachment; filename=\"kasirlite-report.csv\""))
}

pub async fn dashboard_data() -> laravel::Result<ReportData> {
    report(&ReportFilters {
        period: ReportPeriod::Day,
        from_date: None,
        to_date: None,
    })
    .await
    .map(|(data, _)| data)
}

async fn report(filters: &ReportFilters) -> laravel::Result<(ReportData, ReportFilterProps)> {
    let now = laravel::now().in_tz("Asia/Jakarta")?;
    let today = now.date();
    let (from_date, to_date) = match filters.period {
        ReportPeriod::Day => (today, today),
        ReportPeriod::Week => (today.minus(6.days()), today),
        ReportPeriod::Month => (now.first_of_month()?.date(), today),
        ReportPeriod::Custom => {
            let Some(from_date) = filters.from_date else {
                invalid!(from_date => "Choose a start date for the custom report.");
            };
            let Some(to_date) = filters.to_date else {
                invalid!(to_date => "Choose an end date for the custom report.");
            };
            (from_date, to_date)
        }
    };

    if from_date > to_date {
        invalid!(from_date => "The start date must be on or before the end date.");
    }
    if to_date > from_date.checked_add(365.days())? {
        invalid!(to_date => "Report date ranges cannot exceed 366 days.");
    }

    let start = from_date.at(0, 0, 0, 0).in_tz("Asia/Jakarta")?.timestamp();
    let end = to_date
        .checked_add(1.days())?
        .at(0, 0, 0, 0)
        .in_tz("Asia/Jakarta")?
        .timestamp();

    let transactions = db::table("transactions")
        .filter(col("created_at").ge(start))
        .filter(col("created_at").lt(end));
    let gross_revenue = transactions
        .clone()
        .sum::<Decimal>("subtotal")
        .await?
        .unwrap_or_else(zero);
    let discounts = transactions
        .clone()
        .sum::<Decimal>("discount_amount")
        .await?
        .unwrap_or_else(zero);
    let tax_collected = transactions
        .clone()
        .sum::<Decimal>("tax_amount")
        .await?
        .unwrap_or_else(zero);
    let transaction_count = transactions.count().await?;

    let refunds = db::table("refunds")
        .filter(col("created_at").ge(start))
        .filter(col("created_at").lt(end))
        .sum::<Decimal>("amount")
        .await?
        .unwrap_or_else(zero);

    let refunded_tax = db::query!(
        "SELECT COALESCE(SUM(transactions.tax_amount), 0) AS total
         FROM refunds
         INNER JOIN transactions ON transactions.id = refunds.transaction_id
         WHERE refunds.created_at >= {start} AND refunds.created_at < {end}"
    )
    .select_one_as::<DecimalTotal>()
    .await?
    .map_or_else(zero, |row| row.total);

    let net_revenue = &(&gross_revenue - &discounts) - &(&refunds - &refunded_tax);
    let net_tax = &tax_collected - &refunded_tax;

    let gross_profit = db::query!(
        "SELECT COALESCE(SUM(sales.profit), 0) AS total
         FROM (
             SELECT transactions.id,
                    SUM(transaction_items.subtotal)
                    - SUM(transaction_items.unit_cost * transaction_items.quantity)
                    - transactions.discount_amount AS profit
             FROM transactions
             INNER JOIN transaction_items ON transaction_items.transaction_id = transactions.id
             WHERE transactions.created_at >= {start} AND transactions.created_at < {end}
             GROUP BY transactions.id, transactions.discount_amount
         ) AS sales"
    )
    .select_one_as::<DecimalTotal>()
    .await?
    .map_or_else(zero, |row| row.total);
    let refunded_profit = db::query!(
        "SELECT COALESCE(SUM(refunded_sales.profit), 0) AS total
         FROM (
             SELECT refunds.id,
                    SUM(transaction_items.subtotal)
                    - SUM(transaction_items.unit_cost * transaction_items.quantity)
                    - transactions.discount_amount AS profit
             FROM refunds
             INNER JOIN transactions ON transactions.id = refunds.transaction_id
             INNER JOIN transaction_items ON transaction_items.transaction_id = transactions.id
             WHERE refunds.created_at >= {start} AND refunds.created_at < {end}
             GROUP BY refunds.id, transactions.discount_amount
         ) AS refunded_sales"
    )
    .select_one_as::<DecimalTotal>()
    .await?
    .map_or_else(zero, |row| row.total);
    let estimated_gross_profit = &gross_profit - &refunded_profit;

    let completed_status = TransactionStatus::Completed;
    let item_totals = db::query!(
        "SELECT COALESCE(SUM(transaction_items.quantity), 0) AS total
         FROM transaction_items
         INNER JOIN transactions ON transactions.id = transaction_items.transaction_id
         WHERE transactions.created_at >= {start}
           AND transactions.created_at < {end}
           AND transactions.status = {completed_status}"
    )
    .select_one_as::<IntegerTotal>()
    .await?
    .map_or(0, |row| row.total);
    let best_sellers = db::query!(
        "SELECT transaction_items.product_name,
                transaction_items.sku_snapshot,
                SUM(transaction_items.quantity) AS quantity_sold,
                SUM(transaction_items.subtotal) AS revenue
         FROM transaction_items
         INNER JOIN transactions ON transactions.id = transaction_items.transaction_id
         WHERE transactions.created_at >= {start}
           AND transactions.created_at < {end}
           AND transactions.status = {completed_status}
         GROUP BY transaction_items.product_name, transaction_items.sku_snapshot
         ORDER BY quantity_sold DESC, revenue DESC, transaction_items.product_name ASC
         LIMIT 10"
    )
    .select_as::<BestSeller>()
    .await?;
    let payment_breakdown = db::query!(
        "SELECT payments.payment_method,
                SUM(payments.amount) AS amount,
                COUNT(*) AS transaction_count
         FROM payments
         INNER JOIN transactions ON transactions.id = payments.transaction_id
         WHERE transactions.created_at >= {start}
           AND transactions.created_at < {end}
           AND transactions.status = {completed_status}
         GROUP BY payments.payment_method
         ORDER BY amount DESC, payments.payment_method ASC"
    )
    .select_as::<PaymentTotal>()
    .await?;
    let active = true;
    let low_stock = db::query!(
        "SELECT COUNT(*) AS total
         FROM products
         WHERE is_active = {active} AND stock_quantity <= min_stock"
    )
    .select_one_as::<CountTotal>()
    .await?
    .map_or(0, |row| row.total);
    let daily_activity = daily_activity(from_date, to_date).await?;

    Ok((
        ReportData {
            summary: ReportSummary {
                gross_revenue,
                discounts,
                tax_collected,
                refunds,
                refunded_tax,
                net_revenue,
                net_tax,
                estimated_gross_profit,
                transaction_count,
                items_sold: item_totals,
                low_stock_count: low_stock,
            },
            best_sellers,
            payment_breakdown,
            daily_activity,
        },
        ReportFilterProps {
            period: filters.period,
            from_date: from_date.to_string(),
            to_date: to_date.to_string(),
        },
    ))
}

async fn daily_activity(from_date: Date, to_date: Date) -> laravel::Result<Vec<DailyActivity>> {
    let mut daily = Vec::new();
    let mut date = from_date;
    loop {
        let start = date.at(0, 0, 0, 0).in_tz("Asia/Jakarta")?.timestamp();
        let end = date
            .checked_add(1.days())?
            .at(0, 0, 0, 0)
            .in_tz("Asia/Jakarta")?
            .timestamp();
        let transactions = db::table("transactions")
            .filter(col("created_at").ge(start))
            .filter(col("created_at").lt(end))
            .filter(col("status").eq(TransactionStatus::Completed));
        let sales = transactions.clone().sum::<Decimal>("total").await?.unwrap_or_else(zero);
        let transaction_count = transactions.count().await?;
        let refunds = db::table("refunds")
            .filter(col("created_at").ge(start))
            .filter(col("created_at").lt(end))
            .sum::<Decimal>("amount")
            .await?
            .unwrap_or_else(zero);

        daily.push(DailyActivity {
            date: date.to_string(),
            sales,
            refunds,
            transaction_count,
        });
        if date == to_date {
            break;
        }
        date = date.plus(1.days());
    }

    Ok(daily)
}

fn report_csv(data: &ReportData, filters: &ReportFilterProps) -> String {
    let mut rows = vec![
        vec!["KasirLite sales report".to_owned()],
        vec!["From".to_owned(), filters.from_date.clone()],
        vec!["To".to_owned(), filters.to_date.clone()],
        vec![],
        vec!["Metric".to_owned(), "Amount".to_owned()],
        vec!["Gross revenue".to_owned(), data.summary.gross_revenue.to_string()],
        vec!["Discounts".to_owned(), data.summary.discounts.to_string()],
        vec!["Tax collected".to_owned(), data.summary.tax_collected.to_string()],
        vec!["Refunds".to_owned(), data.summary.refunds.to_string()],
        vec!["Refunded tax".to_owned(), data.summary.refunded_tax.to_string()],
        vec!["Net revenue".to_owned(), data.summary.net_revenue.to_string()],
        vec!["Net tax".to_owned(), data.summary.net_tax.to_string()],
        vec![
            "Estimated gross profit".to_owned(),
            data.summary.estimated_gross_profit.to_string(),
        ],
        vec!["Transactions".to_owned(), data.summary.transaction_count.to_string()],
        vec!["Items sold".to_owned(), data.summary.items_sold.to_string()],
        vec![
            "Low-stock products".to_owned(),
            data.summary.low_stock_count.to_string(),
        ],
        vec![],
        vec![
            "Best sellers".to_owned(),
            "SKU".to_owned(),
            "Quantity sold".to_owned(),
            "Revenue".to_owned(),
        ],
    ];

    rows.extend(data.best_sellers.iter().map(|item| {
        vec![
            csv_safe_text(&item.product_name),
            item.sku_snapshot.as_deref().map(csv_safe_text).unwrap_or_default(),
            item.quantity_sold.to_string(),
            item.revenue.to_string(),
        ]
    }));
    rows.push(vec![]);
    rows.push(vec![
        "Payment method".to_owned(),
        "Amount".to_owned(),
        "Transactions".to_owned(),
    ]);
    rows.extend(data.payment_breakdown.iter().map(|payment| {
        vec![
            payment_method_name(payment.payment_method).to_owned(),
            payment.amount.to_string(),
            payment.transaction_count.to_string(),
        ]
    }));
    rows.push(vec![]);
    rows.push(vec![
        "Date".to_owned(),
        "Sales".to_owned(),
        "Refunds".to_owned(),
        "Transactions".to_owned(),
    ]);
    rows.extend(data.daily_activity.iter().map(|day| {
        vec![
            day.date.clone(),
            day.sales.to_string(),
            day.refunds.to_string(),
            day.transaction_count.to_string(),
        ]
    }));

    rows.into_iter()
        .map(|row| row.into_iter().map(csv_cell).collect::<Vec<_>>().join(","))
        .collect::<Vec<_>>()
        .join("\r\n")
}

fn csv_cell(value: String) -> String {
    format!("\"{}\"", value.replace('"', "\"\""))
}

fn csv_safe_text(value: &str) -> String {
    if matches!(
        value.trim_start().chars().next(),
        Some('=' | '+' | '-' | '@' | '\t' | '\r')
    ) {
        format!("'{value}")
    } else {
        value.to_owned()
    }
}

fn payment_method_name(method: PaymentMethod) -> &'static str {
    match method {
        PaymentMethod::Cash => "cash",
        PaymentMethod::BankTransfer => "bank_transfer",
        PaymentMethod::Qris => "qris",
        PaymentMethod::Other => "other",
    }
}

fn zero() -> Decimal {
    Decimal::from(0)
}
