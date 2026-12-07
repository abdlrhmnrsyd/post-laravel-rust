use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum PaymentMethod {
    Cash,
    BankTransfer,
    Qris,
    Other,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum TransactionStatus {
    #[default]
    Completed,
    Refunded,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum InventoryMovementType {
    Sale,
    StockIn,
    StockOut,
    SetCount,
    Refund,
}

#[model]
pub struct Transaction {
    pub id: u64,
    pub cashier_id: u64,
    pub transaction_number: Option<String>,
    pub idempotency_key: String,
    pub subtotal: Decimal,
    pub discount_amount: Decimal,
    pub tax_amount: Decimal,
    pub total: Decimal,
    #[default]
    pub status: TransactionStatus,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct TransactionItem {
    pub id: u64,
    pub transaction_id: u64,
    pub product_id: u64,
    pub product_name: String,
    pub sku_snapshot: Option<String>,
    pub unit: String,
    pub unit_price: Decimal,
    pub unit_cost: Decimal,
    pub quantity: i64,
    pub subtotal: Decimal,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Payment {
    pub id: u64,
    pub transaction_id: u64,
    pub payment_method: PaymentMethod,
    pub amount: Decimal,
    pub cash_received: Option<Decimal>,
    pub change_amount: Decimal,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Refund {
    pub id: u64,
    pub transaction_id: u64,
    pub admin_id: u64,
    pub reason: String,
    pub amount: Decimal,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct InventoryMovement {
    pub id: u64,
    pub product_id: u64,
    pub user_id: u64,
    pub movement_type: InventoryMovementType,
    pub quantity: i64,
    pub previous_stock: i64,
    pub new_stock: i64,
    pub notes: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
