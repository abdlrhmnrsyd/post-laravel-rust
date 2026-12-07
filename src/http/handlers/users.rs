use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::models::{User, UserPolicy, UserRole};

#[laravel::input(fills = User)]
#[validate(authenticated)]
pub struct StoreUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email))]
    pub email: String,
    #[validate(required, min_length(12))]
    pub password: String,
    pub role: UserRole,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateUser {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email, ignore = route("user")))]
    pub email: String,
    pub role: UserRole,
    pub is_active: bool,
    #[validate(min_length(12))]
    pub password: Option<String>,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    let users = User::query()
        .order_by(User::name.asc())
        .order_by(User::id.asc())
        .paginate(15)
        .await?;

    Ok(inertia::render("Users/Index", props! { users }))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(UserPolicy::access_admin, ()).await?;

    Ok(inertia::render("Users/Form", props! { user => Option::<User>::None }))
}

pub async fn store(admin: Authenticated<User>, Valid(input): Valid<StoreUser>) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::access_admin, ()).await?;

    create!(User { ..input }).await?;

    Ok(Redirect::to("/users"))
}

pub async fn edit(admin: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    admin.authorize(UserPolicy::access_admin, ()).await?;
    let user = User::find_or_fail(id).await?;

    Ok(inertia::render("Users/Form", props! { user }))
}

pub async fn update(
    admin: Authenticated<User>,
    Params(id): Params<u64>,
    Valid(input): Valid<UpdateUser>,
) -> laravel::Result<Redirect> {
    admin.authorize(UserPolicy::access_admin, ()).await?;
    if id == admin.id && !input.is_active {
        return Err(laravel::abort(422));
    }

    let mut user = User::find_or_fail(id).await?;
    update!(user {
        name: input.name,
        email: input.email,
        role: input.role,
        is_active: input.is_active,
    })
    .await?;
    if let Some(password) = input.password {
        update!(user { password }).await?;
    }

    Ok(Redirect::to("/users"))
}
