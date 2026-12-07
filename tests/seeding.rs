use app::config::pos::{PosDemoConfig, demo_credentials};

fn blank_config() -> PosDemoConfig {
    PosDemoConfig {
        admin_name: None,
        admin_email: None,
        admin_password: None,
        cashier_name: None,
        cashier_email: None,
        cashier_password: None,
    }
}

fn complete_config() -> PosDemoConfig {
    PosDemoConfig {
        admin_name: Some("Admin".into()),
        admin_email: Some("admin@example.test".into()),
        admin_password: Some("admin-secret".into()),
        cashier_name: Some("Cashier".into()),
        cashier_email: Some("cashier@example.test".into()),
        cashier_password: Some("cashier-secret".into()),
    }
}

#[laravel::test]
fn demo_credentials_are_rejected_outside_local() {
    assert!(demo_credentials(false, complete_config()).is_err());
}

#[laravel::test]
fn demo_credentials_require_all_six_values() {
    assert!(demo_credentials(true, blank_config()).is_err());

    let mut partial = complete_config();
    partial.cashier_password = None;
    assert!(demo_credentials(true, partial).is_err());
}

#[laravel::test]
fn complete_demo_credentials_are_returned_without_defaults() {
    let credentials = demo_credentials(true, complete_config()).expect("all supplied local credentials are accepted");

    assert_eq!(credentials.admin_email, "admin@example.test");
    assert_eq!(credentials.cashier_email, "cashier@example.test");
}
