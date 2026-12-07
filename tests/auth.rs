use app::models::{User, UserRole};
use laravel::db;
use laravel::testing::prelude::*;

async fn user_with_role(role: &str) -> laravel::Result<User> {
    let user = User::factory().create().await?;
    let id = user.id;

    db::query!("UPDATE users SET role = {role} WHERE id = {id}")
        .update()
        .await?;

    Ok(user)
}

#[laravel::test]
async fn guests_are_redirected_to_login_from_the_dashboard(app: Application) {
    app.get("/dashboard").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn admins_can_log_in_and_reach_the_dashboard(app: Application) -> laravel::Result<()> {
    let admin = user_with_role("admin").await?;

    app.post("/login")
        .form([("email", admin.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/dashboard");

    Ok(())
}

#[laravel::test]
async fn cashiers_are_sent_to_the_pos_after_login(app: Application) -> laravel::Result<()> {
    let cashier = user_with_role("cashier").await?;

    app.post("/login")
        .form([("email", cashier.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/pos");

    Ok(())
}

#[laravel::test]
async fn invalid_credentials_do_not_authenticate(app: Application) {
    app.post("/login")
        .form([("email", "missing@example.test"), ("password", "incorrect")])
        .await
        .assert_invalid(&["email"]);
}

#[laravel::test]
async fn the_sixth_failed_login_is_throttled(app: Application) {
    for _ in 0..5 {
        app.post("/login")
            .with_ip([203, 0, 113, 10])
            .form([("email", "cashier@example.test"), ("password", "incorrect")])
            .await
            .assert_invalid(&["email"]);
    }

    app.post("/login")
        .with_ip([203, 0, 113, 10])
        .form([("email", "cashier@example.test"), ("password", "incorrect")])
        .await
        .assert_status(429);
}

#[laravel::test]
async fn logging_out_clears_the_authenticated_session(app: Application) -> laravel::Result<()> {
    let admin = user_with_role("admin").await?;

    app.post("/logout").acting_as(&admin).await.assert_redirect_to("/login");

    app.get("/dashboard").await.assert_redirect_to("/login");

    Ok(())
}

#[laravel::test]
async fn cashiers_cannot_access_the_admin_dashboard(app: Application) -> laravel::Result<()> {
    let cashier = user_with_role("cashier").await?;

    app.get("/dashboard").acting_as(&cashier).await.assert_status(403);

    Ok(())
}

#[laravel::test]
fn only_admins_can_access_admin_routes() {
    assert!(UserRole::Admin.is_admin());
    assert!(!UserRole::Cashier.is_admin());
}
