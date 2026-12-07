use app::models::User;
use laravel::db;
use laravel::http::client::Attachment;
use laravel::storage;
use laravel::testing::prelude::*;

async fn admin_user() -> laravel::Result<User> {
    let mut user = User::factory().create().await?;
    let id = user.id;
    let role = "admin";

    db::query!("UPDATE users SET role = {role} WHERE id = {id}")
        .update()
        .await?;
    user.role = app::models::UserRole::Admin;

    Ok(user)
}

async fn create_category(app: &Application, admin: &User) -> laravel::Result<u64> {
    app.post("/categories")
        .acting_as(admin)
        .form([("name", "Minuman"), ("description", "Minuman kemasan")])
        .await
        .assert_redirect_to("/categories");

    let category_id: Option<u64> = db::table("categories")
        .filter(db::col("name").eq("Minuman"))
        .value("id")
        .await?;

    Ok(category_id.expect("category was created"))
}

async fn create_product(app: &Application, admin: &User, category_id: u64) {
    let category_id = category_id.to_string();
    app.post("/products")
        .acting_as(admin)
        .form([
            ("name", "Kopi Susu"),
            ("sku", "KOPI-001"),
            ("barcode", "899100000001"),
            ("category_id", category_id.as_str()),
            ("unit", "botol"),
            ("purchase_price", "5000.00"),
            ("selling_price", "10000.00"),
            ("min_stock", "3"),
        ])
        .await
        .assert_redirect_to("/products");
}

#[laravel::test]
async fn admins_can_create_categories_and_products(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let category_id = create_category(&app, &admin).await?;

    create_product(&app, &admin, category_id).await;

    app.assert_database_has(
        "products",
        json!({
            "name": "Kopi Susu",
            "sku": "KOPI-001",
            "barcode": "899100000001",
            "category_id": category_id,
            "stock_quantity": 0,
            "min_stock": 3,
            "is_active": true,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn duplicate_product_codes_are_rejected(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let category_id = create_category(&app, &admin).await?;
    create_product(&app, &admin, category_id).await;

    let category_id = category_id.to_string();
    app.post("/products")
        .acting_as(&admin)
        .form([
            ("name", "Kopi Hitam"),
            ("sku", "KOPI-001"),
            ("barcode", "899100000002"),
            ("category_id", category_id.as_str()),
            ("unit", "botol"),
            ("purchase_price", "4000.00"),
            ("selling_price", "9000.00"),
            ("min_stock", "2"),
        ])
        .await
        .assert_invalid(&["sku"]);

    app.post("/products")
        .acting_as(&admin)
        .form([
            ("name", "Kopi Hitam"),
            ("sku", "KOPI-002"),
            ("barcode", "899100000001"),
            ("category_id", category_id.as_str()),
            ("unit", "botol"),
            ("purchase_price", "4000.00"),
            ("selling_price", "9000.00"),
            ("min_stock", "2"),
        ])
        .await
        .assert_invalid(&["barcode"]);

    Ok(())
}

#[laravel::test]
async fn products_are_archived_and_categories_in_use_cannot_be_deleted(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let category_id = create_category(&app, &admin).await?;
    create_product(&app, &admin, category_id).await;

    let product_id: Option<u64> = db::table("products")
        .filter(db::col("sku").eq("KOPI-001"))
        .value("id")
        .await?;
    let product_id = product_id.expect("product was created");

    app.delete(&format!("/products/{product_id}"))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/products");

    app.assert_database_has(
        "products",
        json!({
            "id": product_id,
            "is_active": false,
        }),
    )
    .await;

    app.delete(&format!("/categories/{category_id}"))
        .acting_as(&admin)
        .await
        .assert_status(409);

    Ok(())
}

#[laravel::test]
async fn cashier_cannot_manage_catalog(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;

    app.get("/products").acting_as(&cashier).await.assert_status(403);

    app.get("/categories").acting_as(&cashier).await.assert_status(403);

    Ok(())
}

#[laravel::test]
async fn product_images_are_stored_and_non_images_are_rejected(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("public")?;
    let admin = admin_user().await?;
    let category_id = create_category(&app, &admin).await?;
    let category_id = category_id.to_string();

    app.post("/products")
        .acting_as(&admin)
        .attach("image", Attachment::fake_image("product.png", 48, 48))
        .form([
            ("name", "Teh Botol"),
            ("sku", "TEH-001"),
            ("barcode", "899100000003"),
            ("category_id", category_id.as_str()),
            ("unit", "botol"),
            ("purchase_price", "3000.00"),
            ("selling_price", "6000.00"),
            ("min_stock", "2"),
        ])
        .await
        .assert_redirect_to("/products");

    let image_path: Option<String> = db::table("products")
        .filter(db::col("sku").eq("TEH-001"))
        .value("image_path")
        .await?;
    let image_path = image_path.expect("uploaded image path is saved");
    assert!(storage::disk("public")?.exists(&image_path).await?);

    app.post("/products")
        .acting_as(&admin)
        .attach("image", Attachment::fake("notes.txt", 1))
        .form([
            ("name", "Lampiran Tidak Sah"),
            ("sku", "BAD-001"),
            ("barcode", "899100000004"),
            ("category_id", category_id.as_str()),
            ("unit", "unit"),
            ("purchase_price", "1000.00"),
            ("selling_price", "2000.00"),
            ("min_stock", "0"),
        ])
        .await
        .assert_invalid(&["image"]);

    drop(disk);
    Ok(())
}
