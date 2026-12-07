# KasirLite POS Design

## Intent

Build KasirLite as a real, single-store retail POS for cashiers who need to
complete sales quickly and administrators who manage inventory, users, and
reporting. The existing repository is a Laravel for Rust 0.2.0 starter with
session authentication, Inertia, React, TypeScript, Tailwind, and PostgreSQL
configured. It has no POS domain implementation yet.

## Goals

- Deliver a usable application in verified phases, not a static dashboard.
- Preserve the existing Laravel for Rust and Inertia application foundation.
- Support admin and cashier roles with server-side authorization.
- Keep product, inventory, transaction, payment, and report data consistent.
- Make checkout safe against stale prices, insufficient stock, concurrent sales,
  and retried submissions.
- Use Indonesian Rupiah, Indonesian date/number formatting, and printable
  58mm/80mm receipts.
- Use `Asia/Jakarta` as the store/report timezone and `id-ID` for displayed
  dates and numbers.
- Cover critical workflows with Laravel for Rust feature tests.

## Non-goals

- Multi-store tenancy, online payments, customer accounts, or external
  accounting integrations.
- Replacing Laravel for Rust, Inertia, or the existing React/Tailwind toolchain.
- A separate SPA backed by a second, duplicated API surface.

## Constraints

- Target MySQL, as selected by the user. Enable its Laravel for Rust driver and
  align the sample environment/configuration with MySQL. Keep the existing
  PostgreSQL driver available during local environment transition.
- Use only Laravel for Rust 0.2.0 APIs documented in the dependency's bundled
  documentation. The database guide supports `database-mysql`, `Decimal`,
  transactions, and `lock_for_update`.
- Keep monetary values exact with `laravel::numeric::Decimal`; never use
  floating-point arithmetic for prices or totals.
- Use forward-only migrations and preserve historical transaction item names
  and prices.
- Do not alter the developer's local `.env` or seed production with known
  passwords. Demo credentials must be supplied through local environment
  configuration; demo-account/data seeding is permitted only with
  `APP_ENV=local`.
- Keep errors visible through framework-standard validation and error
  responses; do not disguise database or checkout failures as success.

## Approaches

1. **Keep PostgreSQL.** Reuse the current feature and environment with minimal
   infrastructure changes. This conflicts with the explicit preference for
   MySQL, so it is not selected.
2. **Target MySQL using Laravel for Rust.** Enable the supported MySQL driver,
   configure MySQL as the sample/default target, and use documented model,
   validation, transaction, and row-locking APIs. This matches the user's
   choice and keeps the existing app architecture; selected.
3. **Replace the framework or introduce a separate backend/API.** This would
   duplicate routing, validation, and auth and discard working starter
   configuration, so it is rejected.

## Product and application shape

- A responsive Inertia application with a shared authenticated shell, sidebar,
  top bar, profile/logout menu, breadcrumbs where useful, and mobile
  navigation.
- Main sections: Dashboard, POS, Products, Categories, Stock, Transactions,
  Reports, Settings, and admin-only User Management.
- Use focused resource-oriented Rust handlers, typed request inputs, Laravel
  models and migrations, and React pages under `resources/js/pages/`.
- Use existing Tailwind utilities and small reusable React components; add no
  UI dependency unless the implementation proves it necessary.
- Use a role field on `User` and policies/middleware to protect administrative
  operations. Admins have full access, including the dashboard. Cashiers may
  use the POS, complete sales, print receipts, and see only their own permitted
  transaction history; they cannot access the dashboard, product/category
  management, inventory management, reports, settings, or user management.
  POS catalog lookup is available to cashiers.

## Data and invariants

- Extend users with a role and create categories, products, transactions,
  transaction items, payments, inventory movements, and store settings.
- Enforce unique SKU/barcode where present, foreign keys, useful search/date
  indexes, explicit monetary precision, and deletion rules that preserve
  transaction history.
- Product deletion deactivates/archives the product instead of hard-deleting
  it, preserving catalog references and transaction history.
- Store product name, SKU, unit price, quantity, and item subtotal snapshots on
  each transaction item so later catalog changes cannot rewrite history.
- Never change stock without writing an inventory movement containing movement
  type, quantity, previous/new stock, notes, actor, and timestamp.
- Checkout accepts product identifiers and quantities, plus payment and
  discount inputs. The server reloads authoritative product data, validates
  payment, calculates totals, and writes the transaction, items, payment, stock
  changes, and movement records in one database transaction.
- Lock the affected product rows during checkout and reject insufficient stock
  before any committed changes. Persist a unique checkout idempotency key so a
  retried request cannot create a second sale.
- Snapshot the product's purchase price as each transaction item's historical
  unit cost for estimated gross-profit calculations.
- A transaction uses one payment method and one payment record.
- Completed transactions are retained. Admins may cancel/refund a full
  transaction only; this records an auditable status change, a separate
  immutable refund record, and inventory reversal rather than deleting the
  original sale. Partial refunds are out of scope for the first version.
- Generate the transaction number as `TRX-` followed by the persisted
  transaction ID padded to eight digits.
- The dashboard, reports, and inventory views query persisted records; no
  production statistics are hardcoded.

## Feature behavior

- **Authentication and users:** framework session login/logout, password
  hashing, login throttling, admin/cashier roles, protected routes, and
  environment-provided local demo account setup.
- **Products/categories:** validated CRUD, duplicate SKU/barcode prevention,
  search/filter/sort/pagination, image upload, category product counts,
  product details, stock status, and profit margin.
- **POS and receipts:** searchable catalog by name/SKU/barcode, category
  filters, stock-bounded cart, server-calculated totals, payment method and cash
  received, change calculation, transaction number, receipt detail/reprint,
  tax display, and print CSS selectable for 58mm or 80mm.
- **Inventory:** current-stock overview, stock in/out/adjustment, low-stock
  indicators, and immutable movement history.
- **Transactions/reports:** searchable and date-filtered history/details;
  daily/weekly/monthly/custom sales, product sales, best sellers, inventory,
  payment breakdown, and estimated gross profit; CSV export and print.
- **Settings:** store contact details/logo, currency (IDR default), tax,
  receipt footer/width, low-stock threshold, and theme preference.
- Use clear loading, empty, validation, and success states. Format currency and
  dates for Indonesian users.

## Calculation defaults

- Prices and totals use exact database decimals. IDR is displayed with no
  fractional digits.
- The default tax percentage is 0 until configured by an admin.
- Apply an order-level fixed-amount discount, constrained to the pre-tax
  subtotal; add configured tax on the discounted subtotal. Round the payable
  tax to the nearest whole rupiah before calculating the grand total.
- Cash received is required for cash payments and must cover the payable total;
  change is the difference. Non-cash payments are recorded for exactly the
  payable total, do not accept cash received, and do not produce change.
- Gross profit is estimated from the transaction's historical unit purchase
  cost snapshot, less discounts and refunds; reports label it as an estimate.

## Phases and verification

1. **Foundation:** MySQL configuration, role-aware session auth, shared
   responsive shell, initial settings, and test setup. Verify compilation,
   auth/authorization tests, and existing starter behavior.
2. **Master data:** users, categories, products, image upload, validated CRUD,
   and search/pagination. Verify CRUD, validation, authorization, and category
   deletion constraints.
3. **Core POS:** catalog/cart, checkout/payment, idempotency, transaction
   details, and receipt printing. Verify totals, payment validation, retries,
   insufficient stock, transaction rollback, and receipt output.
4. **Inventory:** adjustments, movement audit trail, low-stock reporting.
   Verify each stock mutation has a matching movement.
5. **Transactions and reports:** filters, admin cancellation/refunds, charts,
   summaries, and exports. Verify report calculations and inventory reversal.
6. **Settings/finalization:** store settings, responsive/accessibility polish,
   security checks, documentation, and full test/build/lint pass.

Run the smallest relevant test set after each phase, then `cargo test`,
`cargo clippy --all-targets`, frontend type-check/build, and the project's
frontend check before considering the application complete. Do not claim a
phase or feature is complete without its relevant verification.

## Builder calls

- Keep work incremental by phase rather than trying to land every feature in
  one unverified change.
- Use the framework's Inertia handlers instead of creating parallel JSON APIs.
- Use local filesystem image storage initially; keep storage configuration
  compatible with the framework filesystem abstraction.
- Create the minimal store settings record in the foundation phase because
  checkout, receipts, and low-stock calculations depend on its defaults; add
  the settings screen and remaining fields in finalization.
- Use SVG/CSS-based charts and simple existing frontend primitives unless a
  dependency is demonstrably necessary.
- Restrict refunds/cancellations to admins; preserve all completed transaction
  records and add reversal movements. Support full-transaction refunds only.
- Treat product and category management, inventory, reports, settings, and
  user management as admin-only; limit cashiers to POS, receipts, and their own
  transaction history.
- Store one payment method and payment record per transaction.
- Use the product's purchase price as the source for the transaction item's
  historical cost snapshot.
- Add tax on top after discount and round tax to the nearest whole IDR.
- Limit login attempts to five failures per minute per normalized email/IP key.
- Include the persisted tax amount on receipts.
- Document the normalized database tables, relationships, and data-integrity
  invariants in README.
- Use `Asia/Jakarta` for business-day filters and `id-ID` for displayed date
  and number formatting.
- Retain the PostgreSQL driver to keep an existing local `.env` usable while
  setting MySQL as the sample/default target. Never modify `.env`.
- Require local demo admin/cashier account values from `POS_ADMIN_NAME`,
  `POS_ADMIN_EMAIL`, `POS_ADMIN_PASSWORD`, `POS_CASHIER_NAME`,
  `POS_CASHIER_EMAIL`, and `POS_CASHIER_PASSWORD`; only seed demo accounts when
  `APP_ENV=local`, and do not provide default passwords.
- Use `TRX-{id}` with the ID zero-padded to eight digits as the persisted
  transaction number.
- Store full refunds as one separate immutable refund record per transaction.
- Use a fixed order-level discount and apply tax after discount, making the
  calculation easy to explain to cashiers.
- Send cashiers to the POS after login and admins to the dashboard.
