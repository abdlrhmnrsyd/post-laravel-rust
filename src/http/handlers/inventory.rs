use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::actions::stock_adjustment::{self, StockAdjustmentInput};
use crate::models::{InventoryMovement, InventoryMovementType, Product, User, UserPolicy};

#[laravel::query]
pub struct InventoryFilters {
    pub search: Option<String>,
    pub low_stock: Option<bool>,
    pub movement_type: Option<InventoryMovementType>,
    pub product_id: Option<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct InventoryFilterProps {
    search: Option<String>,
    low_stock: Option<bool>,
    movement_type: Option<InventoryMovementType>,
    product_id: Option<u64>,
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<InventoryFilters>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let mut products_query = Product::query()
        .filter(Product::is_active.eq(true))
        .order_by(Product::name.asc())
        .order_by(Product::id.asc());
    if let Some(search) = filters.search.as_deref() {
        products_query = products_query
            .filter(Product::name.contains(search) | Product::sku.contains(search) | Product::barcode.contains(search));
    }
    if filters.low_stock == Some(true) {
        products_query = products_query.filter(Product::stock_quantity.le(Product::min_stock));
    }

    let products = products_query.paginate(25).await?.with_query_string();
    let mut movements_query = InventoryMovement::query()
        .order_by(InventoryMovement::created_at.desc())
        .order_by(InventoryMovement::id.desc());
    if let Some(movement_type) = filters.movement_type {
        movements_query = movements_query.filter(InventoryMovement::movement_type.eq(movement_type));
    }
    if let Some(product_id) = filters.product_id {
        movements_query = movements_query.filter(InventoryMovement::product_id.eq(product_id));
    }

    let movements_page = movements_query.paginate(20).await?.with_query_string();
    let product_ids = movements_page
        .items()
        .iter()
        .map(|movement| movement.product_id)
        .collect::<Vec<_>>();
    let user_ids = movements_page
        .items()
        .iter()
        .map(|movement| movement.user_id)
        .collect::<Vec<_>>();
    let product_names = Product::query()
        .filter(Product::id.is_in(product_ids))
        .get()
        .await?
        .into_iter()
        .map(|product| (product.id, product.name))
        .collect::<HashMap<_, _>>();
    let user_names = User::query()
        .filter(User::id.is_in(user_ids))
        .get()
        .await?
        .into_iter()
        .map(|user| (user.id, user.name))
        .collect::<HashMap<_, _>>();
    let filters = InventoryFilterProps {
        search: filters.search,
        low_stock: filters.low_stock,
        movement_type: filters.movement_type,
        product_id: filters.product_id,
    };

    Ok(inertia::render(
        "Inventory/Index",
        props! { products, movements => movements_page, product_names => product_names, user_names => user_names, filters },
    ))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let products = Product::query()
        .filter(Product::is_active.eq(true))
        .order_by(Product::name.asc())
        .order_by(Product::id.asc())
        .get()
        .await?;

    Ok(inertia::render("Inventory/Adjust", props! { products }))
}

pub async fn store(user: Authenticated<User>, Valid(input): Valid<StockAdjustmentInput>) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    stock_adjustment::adjust_stock(input, user.id).await?;

    Ok(Redirect::to("/inventory"))
}
