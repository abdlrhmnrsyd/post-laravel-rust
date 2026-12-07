use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::ValidRequest;
use laravel::validation::invalid;

use crate::models::{User, UserRole};

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[validate(required, email)]
    email: String,
    #[validate(required)]
    password: Password,
    #[serde(default)]
    remember: bool,
}

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {})
}

#[laravel::auth::page(home)]
pub async fn home(Authenticated(user): Authenticated<User>) -> Redirect {
    if user.role.is_admin() {
        Redirect::to("/dashboard")
    } else {
        Redirect::to("/pos")
    }
}

pub async fn login(auth: Auth<User>, login: ValidRequest<Login>) -> laravel::Result<Redirect> {
    let (form, request) = login.into_parts();
    let email = form.email.trim().to_lowercase();
    let key = format!("login:{email}|{}", request.ip());
    let limit = Limit::per_minute(5);

    rate_limit::check(&key, limit).await??;

    let user = match auth.attempt(&email, &form.password).remember(form.remember).await {
        Ok(user) => user,
        Err(error) => {
            rate_limit::hit(&key, limit).await?;
            return Err(error);
        }
    };

    if !user.is_active {
        auth.logout().await?;
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "Akun ini sedang dinonaktifkan.");
    }

    rate_limit::clear(&key).await?;

    Ok(Redirect::to(if user.role == UserRole::Admin {
        "/dashboard"
    } else {
        "/pos"
    }))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/login"))
}
