use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ThemePreference {
    #[default]
    Light,
    Dark,
}

#[model]
pub struct StoreSetting {
    pub id: u64,
    #[default]
    pub store_name: String,
    #[default]
    pub store_address: String,
    pub store_phone: Option<String>,
    #[default]
    pub currency: String,
    #[default]
    pub tax_percentage: Decimal,
    #[default]
    pub receipt_width: i64,
    #[default]
    pub low_stock_threshold: i64,
    pub logo_path: Option<String>,
    #[default]
    pub receipt_footer: String,
    #[default]
    pub theme_preference: ThemePreference,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
