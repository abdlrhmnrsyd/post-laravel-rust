use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::*;

use crate::models::{Category, Product, User, UserPolicy};

#[laravel::input(fills = Product)]
#[validate(authenticated)]
pub struct StoreProduct {
    #[validate(required, max_length(180))]
    pub name: String,
    #[validate(max_length(80), unique(Product::sku))]
    pub sku: Option<String>,
    #[validate(max_length(80), unique(Product::barcode))]
    pub barcode: Option<String>,
    #[validate(exists(Category::id))]
    pub category_id: Option<u64>,
    #[validate(required, max_length(40))]
    pub unit: String,
    #[validate(required, min_value(0))]
    pub purchase_price: Decimal,
    #[validate(required, min_value(0))]
    pub selling_price: Decimal,
    #[validate(required, min_value(0))]
    pub min_stock: i64,
    #[validate(image, max_kilobytes(2048))]
    #[fill(skip)]
    pub image: Option<laravel::http::UploadedFile>,
}

#[laravel::input(fills = Product)]
#[validate(authenticated)]
pub struct UpdateProduct {
    #[validate(required, max_length(180))]
    pub name: String,
    #[validate(max_length(80), unique(Product::sku, ignore = route("product")))]
    pub sku: Option<String>,
    #[validate(max_length(80), unique(Product::barcode, ignore = route("product")))]
    pub barcode: Option<String>,
    #[validate(exists(Category::id))]
    pub category_id: Option<u64>,
    #[validate(required, max_length(40))]
    pub unit: String,
    #[validate(required, min_value(0))]
    pub purchase_price: Decimal,
    #[validate(required, min_value(0))]
    pub selling_price: Decimal,
    #[validate(required, min_value(0))]
    pub min_stock: i64,
}

#[laravel::query]
pub struct ProductFilters {
    pub search: Option<String>,
    pub category_id: Option<u64>,
    pub low_stock: Option<bool>,
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct ProductFilterProps {
    search: Option<String>,
    category_id: Option<u64>,
    low_stock: Option<bool>,
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<ProductFilters>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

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
    if filters.low_stock == Some(true) {
        query = query.filter(Product::stock_quantity.le(Product::min_stock));
    }

    let products = query.paginate(15).await?;
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::name.asc())
        .get()
        .await?;
    let filters = ProductFilterProps {
        search: filters.search,
        category_id: filters.category_id,
        low_stock: filters.low_stock,
    };

    Ok(inertia::render(
        "Products/Index",
        props! { products, categories, filters },
    ))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::name.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Products/Form",
        props! { product => Option::<Product>::None, categories },
    ))
}

pub async fn store(user: Authenticated<User>, Valid(input): Valid<StoreProduct>) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let StoreProduct {
        name,
        sku,
        barcode,
        category_id,
        unit,
        purchase_price,
        selling_price,
        min_stock,
        image,
    } = input;
    let image_path = match image {
        Some(image) => Some(image.store("products").disk("public").await?),
        None => None,
    };

    create!(Product {
        name,
        sku,
        barcode,
        category_id,
        unit,
        purchase_price,
        selling_price,
        min_stock,
        image_path,
    })
    .await?;

    Ok(Redirect::to("/products"))
}

pub async fn show(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let product = Product::find_or_fail(id).await?;

    Ok(inertia::render("Products/Show", props! { product }))
}

pub async fn edit(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let product = Product::find_or_fail(id).await?;
    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::name.asc())
        .get()
        .await?;

    Ok(inertia::render("Products/Form", props! { product, categories }))
}

pub async fn update(
    user: Authenticated<User>,
    Params(id): Params<u64>,
    Valid(input): Valid<UpdateProduct>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let mut product = Product::find_or_fail(id).await?;
    update!(product { ..input }).await?;

    Ok(Redirect::to("/products"))
}

pub async fn destroy(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let mut product = Product::find_or_fail(id).await?;

    update!(product { is_active: false }).await?;

    Ok(Redirect::to("/products"))
}
