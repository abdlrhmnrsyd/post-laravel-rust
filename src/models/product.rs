use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::time::Timestamp;

#[model]
pub struct Product {
    pub id: u64,
    pub category_id: Option<u64>,
    pub name: String,
    pub sku: Option<String>,
    pub barcode: Option<String>,
    #[default]
    pub unit: String,
    pub purchase_price: Decimal,
    pub selling_price: Decimal,
    #[default]
    pub stock_quantity: i64,
    #[default]
    pub min_stock: i64,
    pub image_path: Option<String>,
    #[default]
    pub is_active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
