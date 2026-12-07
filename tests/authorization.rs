use app::models::User;
use laravel::db;
use laravel::testing::prelude::*;

#[laravel::test]
async fn cashier_cannot_access_user_management(app: Application) -> laravel::Result<()> {
    let cashier = User::factory().create().await?;

    app.get("/users").acting_as(&cashier).await.assert_status(403);

    app.post("/users")
        .acting_as(&cashier)
        .form([
            ("name", "Tidak Boleh"),
            ("email", "blocked@example.test"),
            ("password", "secure-password"),
            ("role", "admin"),
        ])
        .await
        .assert_status(403);

    let user_count = User::query().count().await?;
    assert_eq!(user_count, 1);

    Ok(())
}

#[laravel::test]
async fn admin_cannot_disable_their_own_account(app: Application) -> laravel::Result<()> {
    let mut admin = User::factory().create().await?;
    let id = admin.id;
    let role = "admin";
    db::query!("UPDATE users SET role = {role} WHERE id = {id}")
        .update()
        .await?;
    admin.role = app::models::UserRole::Admin;

    app.put(&format!("/users/{id}"))
        .acting_as(&admin)
        .form([
            ("name", admin.name.as_str()),
            ("email", admin.email.as_str()),
            ("role", "admin"),
            ("is_active", "false"),
        ])
        .await
        .assert_status(422);

    Ok(())
}
