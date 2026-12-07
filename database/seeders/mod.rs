use laravel::db::seeder;
use laravel::model::create;

use crate::config::pos::{PosDemoConfig, demo_credentials};
use crate::models::{StoreSetting, User, UserRole};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    if !StoreSetting::query().exists().await? {
        create!(StoreSetting { id: 1 }).await?;
    }

    Ok(())
}

#[seeder(without_events)]
pub async fn demo_accounts() -> laravel::Result<()> {
    let app = laravel::config();
    let config = app.section::<PosDemoConfig>();
    let credentials = demo_credentials(app.app.env.is_local(), config.clone())?;

    create!(User {
        name: credentials.admin_name,
        email: credentials.admin_email,
        role: UserRole::Admin,
        email_verified_at: laravel::now(),
        password: credentials.admin_password,
    })
    .await?;

    create!(User {
        name: credentials.cashier_name,
        email: credentials.cashier_email,
        role: UserRole::Cashier,
        email_verified_at: laravel::now(),
        password: credentials.cashier_password,
    })
    .await?;

    Ok(())
}
