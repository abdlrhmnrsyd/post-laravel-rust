use laravel::db;
use laravel::model::{create, update};
use laravel::validation::invalid;
use serde::{Deserialize, Serialize};

use crate::models::{InventoryMovement, InventoryMovementType, Product};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, laravel::prelude::Enum)]
#[serde(rename_all = "snake_case")]
pub enum StockAdjustmentType {
    StockIn,
    StockOut,
    SetCount,
}

#[laravel::input]
#[validate(authenticated)]
pub struct StockAdjustmentInput {
    #[validate(required, exists(Product::id))]
    pub product_id: u64,
    pub movement_type: StockAdjustmentType,
    #[validate(required, min_value(0), max_value(2147483647))]
    pub quantity: u32,
    #[validate(required, min_length(1), max_length(500))]
    pub notes: String,
}

pub async fn adjust_stock(input: StockAdjustmentInput, user_id: u64) -> laravel::Result<InventoryMovement> {
    if input.notes.trim().is_empty() {
        invalid!(notes => "Provide a reason for the stock adjustment.");
    }
    if input.quantity == 0 && input.movement_type != StockAdjustmentType::SetCount {
        invalid!(quantity => "Enter a quantity greater than zero.");
    }

    db::transaction(async |_| {
        let mut product = Product::query()
            .filter(Product::id.eq(input.product_id))
            .lock_for_update()
            .first()
            .await?
            .ok_or_else(|| laravel::abort(404))?;

        if !product.is_active {
            return Err(laravel::abort(404));
        }

        let previous_stock = product.stock_quantity;
        let requested_quantity = i64::from(input.quantity);
        let new_stock = match input.movement_type {
            StockAdjustmentType::StockIn => {
                let Some(new_stock) = previous_stock.checked_add(requested_quantity) else {
                    invalid!(quantity => "The resulting stock is too large.");
                };
                if new_stock > i64::from(i32::MAX) {
                    invalid!(quantity => "The resulting stock is too large.");
                }
                new_stock
            }
            StockAdjustmentType::StockOut => {
                if requested_quantity > previous_stock {
                    invalid!(quantity => "Stock cannot be reduced below zero.");
                }
                previous_stock - requested_quantity
            }
            StockAdjustmentType::SetCount => requested_quantity,
        };
        let movement_quantity = (new_stock - previous_stock).abs();
        if movement_quantity == 0 {
            invalid!(quantity => "The adjustment must change the on-hand quantity.");
        }

        let movement_type = match input.movement_type {
            StockAdjustmentType::StockIn => InventoryMovementType::StockIn,
            StockAdjustmentType::StockOut => InventoryMovementType::StockOut,
            StockAdjustmentType::SetCount => InventoryMovementType::SetCount,
        };
        update!(product {
            stock_quantity: new_stock
        })
        .await?;
        create!(InventoryMovement {
            product_id: product.id,
            user_id,
            movement_type,
            quantity: movement_quantity,
            previous_stock,
            new_stock,
            notes: Some(input.notes.trim().to_owned()),
        })
        .await
    })
    .await
}
