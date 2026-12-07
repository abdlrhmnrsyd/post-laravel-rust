use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::actions::checkout::{self, CheckoutInput};
use crate::models::{Category, Product, StoreSetting, User};

#[laravel::query]
pub struct PosFilters {
    pub search: Option<String>,
    pub category_id: Option<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PosFilterProps {
    search: Option<String>,
    category_id: Option<u64>,
}

pub async fn index(_user: Authenticated<User>, Query(filters): Query<PosFilters>) -> laravel::Result<Page> {
    let mut query = Product::query()
        .filter(Product::is_active.eq(true))
        .order_by(Product::name.asc())
        .order_by(Product::id.asc());

    if let Some(search) = filters.search.as_deref() {
        query = query
            .filter(Product::name.contains(search) | Product::sku.contains(search) | Product::barcode.contains(search));
    }
    if let Some(category_id) = filters.category_id {
        query = query.filter(Product::category_id.eq(category_id));
    }

    let products = query.paginate(24).await?;
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::name.asc())
        .order_by(Category::id.asc())
        .get()
        .await?;
    let settings = StoreSetting::query()
        .order_by(StoreSetting::id.asc())
        .first()
        .await?
        .ok_or_else(|| laravel::abort(500))?;
    let filters = PosFilterProps {
        search: filters.search,
        category_id: filters.category_id,
    };

    Ok(inertia::render(
        "Pos/Index",
        props! {
            products,
            categories,
            filters,
            tax_percentage => settings.tax_percentage,
            checkout_url => "/pos/checkout",
        },
    ))
}

pub async fn store(user: Authenticated<User>, Valid(input): Valid<CheckoutInput>) -> laravel::Result<Redirect> {
    let transaction = checkout::checkout(input, user.id).await?;

    Ok(Redirect::to(format!("/transactions/{}/receipt", transaction.id)))
}
