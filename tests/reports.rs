use app::models::{Product, StoreSetting, User, UserRole};
use laravel::db;
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::testing::prelude::*;

async fn admin_user() -> laravel::Result<User> {
    let mut user = User::factory().create().await?;
    let id = user.id;
    let role = "admin";
    db::query!("UPDATE users SET role = {role} WHERE id = {id}")
        .update()
        .await?;
    user.role = UserRole::Admin;

    Ok(user)
}

async fn product_with_stock(stock: i64) -> laravel::Result<Product> {
    if !StoreSetting::query().exists().await? {
        create!(StoreSetting { id: 1 }).await?;
    }
    let purchase_price = "5000.00".parse::<Decimal>().expect("valid purchase price");
    let selling_price = "10005.00".parse::<Decimal>().expect("valid selling price");

    create!(Product {
        category_id: None,
        name: "Kopi Laporan",
        sku: "REPORT-001",
        barcode: "899100007001",
        unit: "pcs",
        purchase_price,
        selling_price,
        stock_quantity: stock,
        min_stock: 2,
        image_path: None,
        is_active: true,
    })
    .await
}

async fn update_tax(percentage: &str) -> laravel::Result<()> {
    let settings = StoreSetting::query().first().await?.expect("settings exist");
    let tax_percentage: Decimal = percentage.parse().expect("valid tax percentage");
    let id = settings.id;
    db::query!("UPDATE store_settings SET tax_percentage = {tax_percentage} WHERE id = {id}")
        .update()
        .await?;

    Ok(())
}

async fn complete_sale(
    app: &Application,
    cashier: &User,
    product_id: u64,
    key: &str,
    discount: &str,
    cash_received: &str,
) -> laravel::Result<u64> {
    app.post("/pos/checkout")
        .acting_as(cashier)
        .json(json!({
            "lines": [{ "product_id": product_id, "quantity": 1 }],
            "discount": discount,
            "payment_method": "cash",
            "cash_received": cash_received,
            "idempotency_key": key,
        }))
        .await
        .assert_redirect();

    let id: Option<u64> = db::table("transactions")
        .filter(db::col("idempotency_key").eq(key))
        .value("id")
        .await?;

    Ok(id.expect("checkout creates a transaction"))
}

#[laravel::test]
async fn report_separates_revenue_discount_tax_and_estimated_profit(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let cashier = User::factory().create().await?;
    let product = product_with_stock(4).await?;
    update_tax("11.00").await?;
    complete_sale(&app, &cashier, product.id, "report-totals-1", "1000.00", "11000.00").await?;

    app.get("/reports")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Reports/Index")
        .equals("data.summary.gross_revenue", "10005.00")
        .equals("data.summary.discounts", "1000.00")
        .equals("data.summary.tax_collected", "991.00")
        .equals("data.summary.refunds", "0")
        .equals("data.summary.net_revenue", "9005.00")
        .equals("data.summary.estimated_gross_profit", "4005.00")
        .equals("data.summary.transaction_count", 1)
        .equals("filters.period", "month")
        .has_count("data.best_sellers", 1)
        .equals("data.best_sellers.0.product_name", "Kopi Laporan")
        .equals("data.payment_breakdown.0.payment_method", "cash");

    app.get("/dashboard")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Dashboard/Index")
        .equals("data.summary.net_revenue", "9005.00");

    Ok(())
}

#[laravel::test]
async fn full_refunds_are_subtracted_from_net_revenue_and_profit(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let cashier = User::factory().create().await?;
    let product = product_with_stock(4).await?;
    let transaction_id = complete_sale(&app, &cashier, product.id, "report-refund-1", "1000.00", "10000.00").await?;

    app.post(&format!("/transactions/{transaction_id}/refund"))
        .acting_as(&admin)
        .form([("reason", "Laporan refund penuh")])
        .await
        .assert_redirect_to(format!("/transactions/{transaction_id}"));

    app.get("/reports?period=month")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Reports/Index")
        .equals("data.summary.refunds", "9005.00")
        .equals("data.summary.net_revenue", "0.00")
        .equals("data.summary.estimated_gross_profit", "0.00");

    Ok(())
}

#[laravel::test]
async fn report_csv_uses_the_same_range_and_contains_summary_rows(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let cashier = User::factory().create().await?;
    let product = product_with_stock(4).await?;
    complete_sale(&app, &cashier, product.id, "report-csv-1", "0.00", "11000.00").await?;

    app.get("/reports/export.csv?period=month")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_download("kasirlite-report.csv")
        .assert_header("content-type", "text/csv; charset=utf-8")
        .assert_see("Gross revenue")
        .assert_see("Kopi Laporan");

    Ok(())
}

#[laravel::test]
async fn reports_require_an_admin_account(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;

    app.get("/reports").await.assert_redirect_to("/login");
    app.get("/reports").acting_as(&cashier).await.assert_status(403);
    app.get("/reports/export.csv")
        .acting_as(&cashier)
        .await
        .assert_status(403);

    Ok(())
}
