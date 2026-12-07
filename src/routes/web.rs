use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{
    auth, categories, dashboard, inventory, pos, products, receipts, reports, transactions, users, welcome,
};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/home", auth::home);
        route.post("/logout", auth::logout);
        route.get("/dashboard", dashboard::show);
        route.get("/reports/export.csv", reports::export);
        route.get("/reports", reports::index);

        route.get("/pos", pos::index);
        route.post("/pos/checkout", pos::store);
        route.get("/transactions/{transaction}/receipt", receipts::show);
        route.get("/transactions", transactions::index);
        route.get("/transactions/{transaction}", transactions::show);
        route.post("/transactions/{transaction}/refund", transactions::refund);

        route.get("/inventory", inventory::index);
        route.get("/inventory/adjustments/create", inventory::create);
        route.post("/inventory/adjustments", inventory::store);

        route.get("/categories", categories::index);
        route.get("/categories/create", categories::create);
        route.post("/categories", categories::store);
        route.get("/categories/{category}/edit", categories::edit);
        route.put("/categories/{category}", categories::update);
        route.delete("/categories/{category}", categories::destroy);

        route.get("/products", products::index);
        route.get("/products/create", products::create);
        route.post("/products", products::store);
        route.get("/products/{product}/edit", products::edit);
        route.get("/products/{product}", products::show);
        route.put("/products/{product}", products::update);
        route.delete("/products/{product}", products::destroy);

        route.get("/users", users::index);
        route.get("/users/create", users::create);
        route.post("/users", users::store);
        route.get("/users/{user}/edit", users::edit);
        route.put("/users/{user}", users::update);
    });

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
