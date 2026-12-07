use app::models::User;
use laravel::db;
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

#[laravel::test]
async fn admins_can_create_and_disable_cashier_accounts(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;

    app.post("/users")
        .acting_as(&admin)
        .form([
            ("name", "Kasir Baru"),
            ("email", "kasir-baru@example.test"),
            ("password", "secure-password"),
            ("role", "cashier"),
        ])
        .await
        .assert_redirect_to("/users");

    app.assert_database_has(
        "users",
        json!({
            "name": "Kasir Baru",
            "email": "kasir-baru@example.test",
            "role": "cashier",
        }),
    )
    .await;

    let user_id: Option<u64> = db::table("users")
        .filter(db::col("email").eq("kasir-baru@example.test"))
        .value("id")
        .await?;
    let user_id = user_id.expect("user was created");

    app.put(&format!("/users/{user_id}"))
        .acting_as(&admin)
        .form([
            ("name", "Kasir Nonaktif"),
            ("email", "kasir-baru@example.test"),
            ("role", "cashier"),
            ("is_active", "false"),
        ])
        .await
        .assert_redirect_to("/users");

    app.assert_database_has(
        "users",
        json!({
            "id": user_id,
            "is_active": false,
        }),
    )
    .await;

    app.post("/login")
        .form([("email", "kasir-baru@example.test"), ("password", "secure-password")])
        .await
        .assert_invalid(&["email"]);

    Ok(())
}

#[laravel::test]
async fn duplicate_user_email_is_rejected(app: Application) -> laravel::Result<()> {
    let admin = admin_user().await?;
    let existing = User::factory().create().await?;

    app.post("/users")
        .acting_as(&admin)
        .form([
            ("name", "Duplikat"),
            ("email", existing.email.as_str()),
            ("password", "secure-password"),
            ("role", "cashier"),
        ])
        .await
        .assert_invalid(&["email"]);

    Ok(())
}
