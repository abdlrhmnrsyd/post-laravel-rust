use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::models::{Category, Product, User, UserPolicy};

#[laravel::input(fills = Category)]
#[validate(authenticated)]
pub struct StoreCategory {
    #[validate(required, max_length(120), unique(Category::name))]
    pub name: String,
    #[validate(max_length(1000))]
    pub description: Option<String>,
}

#[laravel::input(fills = Category)]
#[validate(authenticated)]
pub struct UpdateCategory {
    #[validate(required, max_length(120), unique(Category::name, ignore = route("category")))]
    pub name: String,
    #[validate(max_length(1000))]
    pub description: Option<String>,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let categories = Category::query()
        .order_by(Category::name.asc())
        .order_by(Category::id.asc())
        .paginate(15)
        .await?;

    Ok(inertia::render("Categories/Index", props! { categories }))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    Ok(inertia::render(
        "Categories/Form",
        props! { category => Option::<Category>::None },
    ))
}

pub async fn store(user: Authenticated<User>, Valid(input): Valid<StoreCategory>) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    create!(Category { ..input }).await?;

    Ok(Redirect::to("/categories"))
}

pub async fn edit(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let category = Category::find_or_fail(id).await?;

    Ok(inertia::render("Categories/Form", props! { category }))
}

pub async fn update(
    user: Authenticated<User>,
    Params(id): Params<u64>,
    Valid(input): Valid<UpdateCategory>,
) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let mut category = Category::find_or_fail(id).await?;

    update!(category { ..input }).await?;

    Ok(Redirect::to("/categories"))
}

pub async fn destroy(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Redirect> {
    user.authorize(UserPolicy::access_admin, ()).await?;
    let category = Category::find_or_fail(id).await?;

    if Product::query()
        .filter(Product::category_id.eq(category.id))
        .exists()
        .await?
    {
        return Err(laravel::abort(409));
    }

    category.delete().await?;

    Ok(Redirect::to("/categories"))
}
