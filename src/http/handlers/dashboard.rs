use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{User, UserPolicy};

pub async fn show(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let data = crate::http::handlers::reports::dashboard_data().await?;
    Ok(inertia::render("Dashboard/Index", props! { data }))
}
