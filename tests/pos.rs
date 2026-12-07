use app::models::{Product, StoreSetting, User, UserRole};
use laravel::db;
use laravel::model::create;
use laravel::numeric::Decimal;
use laravel::testing::prelude::*;

async fn product_with_stock(stock: i64, price: &str) -> laravel::Result<Product> {
    if !StoreSetting::query().exists().await? {
        create!(StoreSetting { id: 1 }).await?;
    }

    let purchase_price = "5000.00".parse::<Decimal>().expect("valid purchase price");
    let selling_price = price.parse::<Decimal>().expect("valid selling price");

    create!(Product {
        category_id: None,
        name: "Produk Uji",
        sku: "TEST-001",
        barcode: "899100009999",
        unit: "pcs",
        purchase_price,
        selling_price,
        stock_quantity: stock,
        min_stock: 0,
        image_path: None,
        is_active: true,
    })
    .await
}

fn checkout_payload(product_id: u64, quantity: u32, key: &str, cash: &str) -> serde_json::Value {
    json!({
        "lines": [{ "product_id": product_id, "quantity": quantity }],
        "discount": "0.00",
        "payment_method": "cash",
        "cash_received": cash,
        "idempotency_key": key,
    })
}

#[laravel::test]
async fn checkout_records_exact_totals_payment_and_stock_movement(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(10, "10000.00").await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(json!({
            "lines": [{ "product_id": product.id, "quantity": 2 }],
            "discount": "1000.00",
            "payment_method": "cash",
            "cash_received": "20000.00",
            "idempotency_key": "checkout-exact-1",
        }))
        .await
        .assert_redirect();

    app.assert_database_count("transactions", 1).await;
    app.assert_database_count("transaction_items", 1).await;
    app.assert_database_count("payments", 1).await;
    app.assert_database_count("inventory_movements", 1).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 8 }))
        .await;
    app.assert_database_has(
        "inventory_movements",
        json!({
            "product_id": product.id,
            "user_id": cashier.id,
            "movement_type": "sale",
            "quantity": 2,
            "previous_stock": 10,
            "new_stock": 8,
        }),
    )
    .await;

    let subtotal = db::table("transactions").value::<Decimal>("subtotal").await?;
    let total = db::table("transactions").value::<Decimal>("total").await?;
    let change = db::table("payments").value::<Decimal>("change_amount").await?;
    let transaction_number = db::table("transactions").value::<String>("transaction_number").await?;
    assert_eq!(subtotal, Some("20000.00".parse().expect("valid total")));
    assert_eq!(total, Some("19000.00".parse().expect("valid total")));
    assert_eq!(change, Some("1000.00".parse().expect("valid change")));
    assert!(transaction_number.unwrap().starts_with("TRX-"));

    Ok(())
}

#[laravel::test]
async fn insufficient_stock_and_zero_quantity_leave_no_sale(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(1, "10000.00").await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(checkout_payload(product.id, 2, "checkout-stock-1", "20000.00"))
        .await
        .assert_status(422);

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(checkout_payload(product.id, 0, "checkout-zero-1", "0.00"))
        .await
        .assert_status(422);

    app.assert_database_count("transactions", 0).await;
    app.assert_database_count("payments", 0).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 1 }))
        .await;

    Ok(())
}

#[laravel::test]
async fn insufficient_cash_and_cash_on_non_cash_methods_are_rejected(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(3, "10000.00").await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(checkout_payload(product.id, 1, "checkout-cash-short", "9000.00"))
        .await
        .assert_status(422);

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(json!({
            "lines": [{ "product_id": product.id, "quantity": 1 }],
            "discount": "0.00",
            "payment_method": "qris",
            "cash_received": "10000.00",
            "idempotency_key": "checkout-qris-cash",
        }))
        .await
        .assert_status(422);

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(json!({
            "lines": [{ "product_id": product.id, "quantity": 1 }],
            "discount": "10001.00",
            "payment_method": "cash",
            "cash_received": "0.00",
            "idempotency_key": "checkout-discount-over",
        }))
        .await
        .assert_status(422);

    app.assert_database_count("transactions", 0).await;
    app.assert_database_count("payments", 0).await;

    Ok(())
}

#[laravel::test]
async fn non_cash_payment_records_payable_amount_without_cash_change(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(3, "10000.00").await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(json!({
            "lines": [{ "product_id": product.id, "quantity": 1 }],
            "discount": "0.00",
            "payment_method": "qris",
            "cash_received": null,
            "idempotency_key": "checkout-qris-valid",
        }))
        .await
        .assert_redirect();

    app.assert_database_has(
        "payments",
        json!({
            "payment_method": "qris",
            "amount": "10000.00",
            "cash_received": null,
            "change_amount": "0.00",
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn simultaneous_checkouts_cannot_sell_the_same_last_unit(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(1, "10000.00").await?;
    let first_payload = checkout_payload(product.id, 1, "checkout-race-1", "10000.00");
    let second_payload = checkout_payload(product.id, 1, "checkout-race-2", "10000.00");

    let (first, second) = tokio::join!(
        app.post("/pos/checkout").acting_as(&cashier).json(first_payload),
        app.post("/pos/checkout").acting_as(&cashier).json(second_payload),
    );

    let statuses = [first.status(), second.status()];
    assert_eq!(statuses.iter().filter(|&&status| status == 302).count(), 1);
    assert_eq!(statuses.iter().filter(|&&status| status == 422).count(), 1);
    app.assert_database_count("transactions", 1).await;
    app.assert_database_count("transaction_items", 1).await;
    app.assert_database_count("payments", 1).await;
    app.assert_database_count("inventory_movements", 1).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 0 }))
        .await;

    Ok(())
}

#[laravel::test]
async fn pos_routes_require_authentication(app: Application) {
    app.get("/pos").await.assert_redirect_to("/login");
    app.post("/pos/checkout").json(json!({})).await.assert_status(401);
}

#[laravel::test]
async fn pos_catalog_supports_search_and_returns_checkout_props(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let _product = product_with_stock(3, "10000.00").await?;

    app.get("/pos?search=Uji")
        .acting_as(&cashier)
        .await
        .assert_inertia()
        .component("Pos/Index")
        .has_count("products.data", 1)
        .has("categories")
        .equals("checkout_url", "/pos/checkout");

    app.get("/pos?search=tidak-ada")
        .acting_as(&cashier)
        .await
        .assert_inertia()
        .component("Pos/Index")
        .has_count("products.data", 0);

    Ok(())
}

#[laravel::test]
async fn receipt_displays_saved_sale_and_only_owner_or_admin_can_open_it(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(3, "10000.00").await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(checkout_payload(product.id, 1, "checkout-receipt-1", "12000.00"))
        .await
        .assert_redirect();

    let transaction_id: Option<u64> = db::table("transactions").value("id").await?;
    let transaction_id = transaction_id.expect("checkout creates a transaction");
    let receipt_url = format!("/transactions/{transaction_id}/receipt");

    app.get(&receipt_url)
        .acting_as(&cashier)
        .await
        .assert_inertia()
        .component("Transactions/Receipt")
        .equals("transaction.transaction_number", format!("TRX-{transaction_id:08}"))
        .equals("items.0.product_name", "Produk Uji")
        .equals("items.0.sku_snapshot", "TEST-001")
        .equals("payment.payment_method", "cash")
        .equals("settings.receipt_width", 80);

    let other_cashier = User::factory().create().await?;
    app.get(&receipt_url).acting_as(&other_cashier).await.assert_status(404);

    let mut admin = User::factory().create().await?;
    let admin_id = admin.id;
    let admin_role = "admin";
    db::query!("UPDATE users SET role = {admin_role} WHERE id = {admin_id}")
        .update()
        .await?;
    admin.role = UserRole::Admin;
    app.get(&receipt_url)
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Transactions/Receipt")
        .has("payment.change_amount")
        .has("transaction.tax_amount");

    Ok(())
}

#[laravel::test]
async fn duplicate_checkout_key_returns_one_sale_and_decrements_stock_once(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(3, "10000.00").await?;
    let payload = checkout_payload(product.id, 1, "checkout-retry-1", "10000.00");

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(payload.clone())
        .await
        .assert_redirect();
    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(payload)
        .await
        .assert_redirect();

    app.assert_database_count("transactions", 1).await;
    app.assert_database_count("payments", 1).await;
    app.assert_database_count("inventory_movements", 1).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 2 }))
        .await;

    Ok(())
}

#[laravel::test]
async fn checkout_rounds_tax_to_whole_rupiah_after_discount(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(2, "10005.00").await?;
    let tax_percentage: Decimal = "11.00".parse().expect("valid tax percentage");
    db::query!("UPDATE store_settings SET tax_percentage = {tax_percentage} WHERE id = 1")
        .update()
        .await?;

    app.post("/pos/checkout")
        .acting_as(&cashier)
        .json(checkout_payload(product.id, 1, "checkout-tax-rounding", "12000.00"))
        .await
        .assert_redirect();

    let tax = db::table("transactions").value::<Decimal>("tax_amount").await?;
    let total = db::table("transactions").value::<Decimal>("total").await?;
    assert_eq!(tax, Some("1101.00".parse().expect("rounded tax")));
    assert_eq!(total, Some("11106.00".parse().expect("payable total")));

    Ok(())
}
