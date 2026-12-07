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
    let selling_price = "10000.00".parse::<Decimal>().expect("valid selling price");

    create!(Product {
        category_id: None,
        name: "Produk Refund",
        sku: "REFUND-001",
        barcode: "899100009001",
        unit: "pcs",
        purchase_price,
        selling_price,
        stock_quantity: stock,
        min_stock: 1,
        image_path: None,
        is_active: true,
    })
    .await
}

async fn complete_sale(app: &Application, cashier: &User, product_id: u64, key: &str) -> laravel::Result<u64> {
    app.post("/pos/checkout")
        .acting_as(cashier)
        .json(json!({
            "lines": [{ "product_id": product_id, "quantity": 2 }],
            "discount": "1000.00",
            "payment_method": "cash",
            "cash_received": "20000.00",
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
async fn admin_full_refund_restores_stock_once_and_preserves_the_sale(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let cashier = User::factory().create().await?;
    let product = product_with_stock(5).await?;
    let transaction_id = complete_sale(&app, &cashier, product.id, "refund-test-1").await?;

    app.post(&format!("/transactions/{transaction_id}/refund"))
        .acting_as(&admin)
        .form([("reason", "Pembelian dibatalkan")])
        .await
        .assert_redirect_to(format!("/transactions/{transaction_id}"));

    app.assert_database_count("refunds", 1).await;
    app.assert_database_count("transaction_items", 1).await;
    app.assert_database_count("payments", 1).await;
    app.assert_database_count("inventory_movements", 2).await;
    app.assert_database_has(
        "transactions",
        json!({ "id": transaction_id, "status": "refunded", "total": "19000.00" }),
    )
    .await;
    app.assert_database_has(
        "refunds",
        json!({
            "transaction_id": transaction_id,
            "admin_id": admin.id,
            "amount": "19000.00",
            "reason": "Pembelian dibatalkan",
        }),
    )
    .await;
    app.assert_database_has(
        "inventory_movements",
        json!({
            "product_id": product.id,
            "movement_type": "refund",
            "quantity": 2,
            "previous_stock": 3,
            "new_stock": 5,
        }),
    )
    .await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 5 }))
        .await;

    let duplicate = app
        .post(&format!("/transactions/{transaction_id}/refund"))
        .acting_as(&admin)
        .form([("reason", "Pengembalian ulang")])
        .await;
    duplicate.assert_invalid(&["reason"]);
    app.assert_database_count("refunds", 1).await;
    app.assert_database_count("inventory_movements", 2).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 5 }))
        .await;

    Ok(())
}

#[laravel::test]
async fn transaction_history_is_searchable_and_date_filtered(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(5).await?;
    let transaction_id = complete_sale(&app, &cashier, product.id, "history-search-1").await?;
    let transaction_number = format!("TRX-{transaction_id:08}");

    app.get(&format!(
        "/transactions?search={transaction_number}&from_date=2020-01-01&to_date=2099-12-31"
    ))
    .acting_as(&cashier)
    .await
    .assert_inertia()
    .component("Transactions/Index")
    .has_count("transactions.data", 1)
    .equals("transactions.data.0.transaction_number", transaction_number);

    app.get("/transactions?from_date=2099-01-01&to_date=2099-12-31")
        .acting_as(&cashier)
        .await
        .assert_inertia()
        .component("Transactions/Index")
        .has_count("transactions.data", 0);

    app.get(&format!("/transactions/{transaction_id}"))
        .acting_as(&cashier)
        .await
        .assert_inertia()
        .component("Transactions/Show")
        .equals("items.0.product_name", "Produk Refund")
        .has("payment.payment_method");

    Ok(())
}

#[laravel::test]
async fn cashiers_cannot_refund_or_view_another_cashiers_transaction(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let cashier = User::factory().create().await?;
    let product = product_with_stock(5).await?;
    let transaction_id = complete_sale(&app, &owner, product.id, "history-private-1").await?;

    app.get(&format!("/transactions/{transaction_id}"))
        .acting_as(&cashier)
        .await
        .assert_status(404);
    app.post(&format!("/transactions/{transaction_id}/refund"))
        .acting_as(&cashier)
        .form([("reason", "Tidak diizinkan")])
        .await
        .assert_status(403);

    app.assert_database_count("refunds", 0).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 3 }))
        .await;

    Ok(())
}
