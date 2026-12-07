use app::models::{Product, User, UserRole};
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
    let purchase_price = "5000.00".parse::<Decimal>().expect("valid purchase price");
    let selling_price = "10000.00".parse::<Decimal>().expect("valid selling price");

    create!(Product {
        category_id: None,
        name: "Kopi Persediaan",
        sku: "STOCK-001",
        barcode: "899100008001",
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

#[laravel::test]
async fn admin_stock_adjustments_are_audited_with_before_and_after_quantities(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let product = product_with_stock(0).await?;

    for (movement_type, quantity, notes) in [
        ("stock_in", "5", "Penerimaan barang"),
        ("stock_out", "2", "Barang rusak"),
        ("set_count", "0", "Hitung fisik"),
    ] {
        app.post("/inventory/adjustments")
            .acting_as(&admin)
            .form([
                ("product_id", product.id.to_string().as_str()),
                ("movement_type", movement_type),
                ("quantity", quantity),
                ("notes", notes),
            ])
            .await
            .assert_redirect_to("/inventory");
    }

    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 0 }))
        .await;
    app.assert_database_count("inventory_movements", 3).await;
    app.assert_database_has(
        "inventory_movements",
        json!({
            "product_id": product.id,
            "user_id": admin.id,
            "movement_type": "stock_in",
            "quantity": 5,
            "previous_stock": 0,
            "new_stock": 5,
            "notes": "Penerimaan barang",
        }),
    )
    .await;
    app.assert_database_has(
        "inventory_movements",
        json!({
            "product_id": product.id,
            "movement_type": "stock_out",
            "quantity": 2,
            "previous_stock": 5,
            "new_stock": 3,
            "notes": "Barang rusak",
        }),
    )
    .await;
    app.assert_database_has(
        "inventory_movements",
        json!({
            "product_id": product.id,
            "movement_type": "set_count",
            "quantity": 3,
            "previous_stock": 3,
            "new_stock": 0,
            "notes": "Hitung fisik",
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn stock_out_below_zero_is_rejected_without_writes(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let product = product_with_stock(2).await?;

    app.post("/inventory/adjustments")
        .acting_as(&admin)
        .form([
            ("product_id", product.id.to_string().as_str()),
            ("movement_type", "stock_out"),
            ("quantity", "3"),
            ("notes", "Melebihi stok"),
        ])
        .await
        .assert_invalid(&["quantity"]);

    app.assert_database_count("inventory_movements", 0).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 2 }))
        .await;

    Ok(())
}

#[laravel::test]
async fn only_admins_can_open_or_change_inventory(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    let product = product_with_stock(2).await?;

    app.get("/inventory").acting_as(&cashier).await.assert_status(403);
    app.post("/inventory/adjustments")
        .acting_as(&cashier)
        .form([
            ("product_id", product.id.to_string().as_str()),
            ("movement_type", "stock_in"),
            ("quantity", "4"),
            ("notes", "Tidak diizinkan"),
        ])
        .await
        .assert_status(403);

    app.assert_database_count("inventory_movements", 0).await;
    app.assert_database_has("products", json!({ "id": product.id, "stock_quantity": 2 }))
        .await;

    Ok(())
}
