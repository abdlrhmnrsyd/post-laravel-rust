use app::models::{StoreSetting, User, UserRole};
use laravel::db;
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::storage;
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

async fn settings() -> laravel::Result<StoreSetting> {
    if let Some(settings) = StoreSetting::query().first().await? {
        return Ok(settings);
    }

    create!(StoreSetting { id: 1 }).await
}

#[laravel::test]
async fn settings_page_shows_store_defaults_to_admins(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    settings().await?;

    app.get("/settings")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("Settings/Index")
        .equals("settings.store_name", "KasirLite")
        .equals("settings.currency", "IDR")
        .equals("settings.tax_percentage", "0.00")
        .equals("settings.receipt_width", 80)
        .equals("settings.low_stock_threshold", 5)
        .equals("settings.theme_preference", "light");

    Ok(())
}

#[laravel::test]
async fn admins_can_update_store_settings_and_upload_a_logo(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    settings().await?;
    let disk = storage::fake("public")?;

    app.post("/settings")
        .acting_as(&admin)
        .attach("logo", Attachment::fake_image("store-logo.png", 320, 160))
        .form([
            ("store_name", "Kedai Asit"),
            ("store_address", "Jl. Contoh No. 10"),
            ("store_phone", "08123456789"),
            ("tax_percentage", "11.00"),
            ("receipt_width", "58"),
            ("low_stock_threshold", "8"),
            ("receipt_footer", "Sampai jumpa kembali"),
            ("theme_preference", "dark"),
        ])
        .await
        .assert_redirect_to("/settings");

    let settings = StoreSetting::query().first().await?.expect("settings exist");
    assert_eq!(settings.store_name, "Kedai Asit");
    app.assert_database_has(
        "store_settings",
        json!({
            "id": settings.id,
            "store_phone": "08123456789",
            "tax_percentage": "11.00",
            "receipt_width": 58,
            "low_stock_threshold": 8,
            "receipt_footer": "Sampai jumpa kembali",
            "theme_preference": "dark",
        }),
    )
    .await;
    let logo_path: Option<String> = db::table("store_settings").value("logo_path").await?;
    let logo_path = logo_path.expect("logo path saved");
    disk.assert_exists(&logo_path).await;

    Ok(())
}

#[laravel::test]
async fn cashiers_cannot_view_or_change_store_settings(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;
    settings().await?;
    let original_name = StoreSetting::query().first().await?.expect("settings exist").store_name;

    app.get("/settings").acting_as(&cashier).await.assert_status(403);
    app.post("/settings")
        .acting_as(&cashier)
        .form([
            ("store_name", "Tidak boleh"),
            ("store_address", ""),
            ("store_phone", ""),
            ("tax_percentage", "0"),
            ("receipt_width", "80"),
            ("low_stock_threshold", "5"),
            ("receipt_footer", ""),
            ("theme_preference", "light"),
        ])
        .await
        .assert_status(403);

    assert_eq!(
        StoreSetting::query().first().await?.expect("settings exist").store_name,
        original_name
    );

    Ok(())
}
