use laravel::config::Section;

#[derive(Clone, Section)]
pub struct PosDemoConfig {
    #[env("POS_ADMIN_NAME")]
    pub admin_name: Option<String>,
    #[env("POS_ADMIN_EMAIL")]
    pub admin_email: Option<String>,
    #[env("POS_ADMIN_PASSWORD")]
    pub admin_password: Option<String>,
    #[env("POS_CASHIER_NAME")]
    pub cashier_name: Option<String>,
    #[env("POS_CASHIER_EMAIL")]
    pub cashier_email: Option<String>,
    #[env("POS_CASHIER_PASSWORD")]
    pub cashier_password: Option<String>,
}

pub struct DemoCredentials {
    pub admin_name: String,
    pub admin_email: String,
    pub admin_password: String,
    pub cashier_name: String,
    pub cashier_email: String,
    pub cashier_password: String,
}

pub fn demo_credentials(is_local: bool, config: PosDemoConfig) -> laravel::Result<DemoCredentials> {
    if !is_local {
        return Err(laravel::Error::msg(
            "Demo accounts may only be seeded when APP_ENV=local.",
        ));
    }

    Ok(DemoCredentials {
        admin_name: required(config.admin_name, "POS_ADMIN_NAME")?,
        admin_email: required(config.admin_email, "POS_ADMIN_EMAIL")?.trim().to_lowercase(),
        admin_password: required(config.admin_password, "POS_ADMIN_PASSWORD")?,
        cashier_name: required(config.cashier_name, "POS_CASHIER_NAME")?,
        cashier_email: required(config.cashier_email, "POS_CASHIER_EMAIL")?
            .trim()
            .to_lowercase(),
        cashier_password: required(config.cashier_password, "POS_CASHIER_PASSWORD")?,
    })
}

fn required(value: Option<String>, name: &str) -> laravel::Result<String> {
    value
        .filter(|value| !value.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg(format!("Set {name} before seeding demo accounts.")))
}
