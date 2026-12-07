# KasirLite POS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build KasirLite as a secure, database-backed, single-store POS with admin/cashier roles, safe checkout, inventory auditing, receipts, and real reports.

**Architecture:** Keep Laravel for Rust 0.2.0, its session auth, typed models/validation, and Inertia + React frontend. Use resource-oriented handlers and focused domain actions; checkout is a single MySQL transaction that recalculates totals, locks stock rows, writes immutable sale snapshots, and honors an idempotency key. Deliver the system in independently tested phases.

**Tech Stack:** Rust, Laravel for Rust 0.2.0, MySQL, Inertia v3, React 19, TypeScript, Tailwind CSS 4, existing Vite Plus tooling, `laravel::numeric::Decimal`.

**Spec:** [2026-12-07-kasir-lite-design.md](../specs/2026-12-07-kasir-lite-design.md)

## Global Constraints

- Target MySQL using the supported `database-mysql` feature; retain the existing PostgreSQL feature during local environment transition and do not edit `.env`.
- Never use Laravel PHP, Eloquent, or unverified framework APIs; use the installed Laravel for Rust 0.2.0 docs.
- Keep monetary values exact with `laravel::numeric::Decimal`; never use floating-point arithmetic for prices or totals.
- Use forward-only migrations; put MySQL table DDL in separate migrations and preserve transaction history.
- Cashiers can use POS, receipts, and their own transaction history only; master data, inventory, reports, settings, users, and refunds are admin-only.
- Use `Asia/Jakarta` for business-day filters and `id-ID` for displayed dates and numbers.
- Recalculate prices/totals on the server; checkout must use one transaction, lock/check stock, prevent negative inventory, and deduplicate by a unique idempotency key.
- Every stock change must have an inventory movement; completed transactions are retained and refunds reverse stock through auditable movements.
- Use existing dependencies and Tailwind patterns; do not add dependencies without a demonstrated requirement.
- Keep the sample environment targeted to MySQL; never change the developer's local `.env` or ship known demo passwords.

## Review Focus

1. A repeated or concurrent checkout for the same key/product must not create duplicate sales or oversell stock. Test in `tests/pos.rs` with repeated keys and competing stock requests.
2. Negative/zero quantities, excessive discounts, insufficient cash, and cash received attached to a non-cash method must fail validation without changing stock or creating a transaction. Test in `tests/pos.rs`.
3. A cashier must not view another cashier's transaction or access an admin-only route, including by direct URL. Test in `tests/authorization.rs`.
4. Product/category deletion must not break historical items or remove categories still in use. Test in `tests/catalog.rs`.
5. Tax rounding, refunds, empty date ranges, and report boundaries must preserve totals and distinguish revenue, discounts, refunds, and estimated gross profit. Test tax rounding in `tests/pos.rs`, refund behavior in `tests/transactions.rs`, and report boundaries in `tests/reports.rs`.

---

## File Structure

- `src/models/user.rs`, `src/models/mod.rs`: existing user auth model, role, policy, and model exports.
- `src/models/category.rs`, `src/models/product.rs`: catalog models and factories.
- `src/models/transaction.rs`: transaction, item/payment/refund model types and payment/status enums.
- `src/models/inventory_movement.rs`, `src/models/store_setting.rs`: stock audit and singleton settings models.
- `src/actions/mod.rs`, `src/actions/checkout.rs`, `src/actions/stock_adjustment.rs`, `src/actions/refund_transaction.rs`: domain operations with multi-record invariants.
- `src/http/handlers/`: resource modules for auth, dashboard, categories, products, users, POS, inventory, transactions, reports, and settings.
- `src/routes/web.rs`, `src/http/handlers/mod.rs`, `src/app.rs`: web route wiring, auth/middleware, and Inertia setup.
- `database/migrations/`: one table change per migration; `database/seeders/mod.rs`: local demo data and environment-provided accounts.
- `tests/auth.rs`, `tests/seeding.rs`, `tests/authorization.rs`, `tests/catalog.rs`, `tests/users.rs`, `tests/pos.rs`, `tests/inventory.rs`, `tests/transactions.rs`, `tests/reports.rs`, `tests/settings.rs`: focused HTTP feature tests.
- `resources/js/layouts/AppLayout.tsx`, `resources/js/components/`: reusable authenticated shell and controls.
- `resources/js/pages/Auth/`, `Dashboard/`, `Categories/`, `Products/`, `Users/`, `Pos/`, `Inventory/`, `Transactions/`, `Reports/`, `Settings/`: Inertia pages.
- `resources/css/app.css`: shared theme, responsive behavior, and print styles.
- `Cargo.toml`, `Cargo.lock`, `src/config/database.rs`, `.env.example`: MySQL driver/configuration and sample environment.

## Task 1: MySQL Target, Authentication, and App Shell

**Files:**
- Modify: `Cargo.toml`, `Cargo.lock`, `src/config/database.rs`, `.env.example`
- Modify: `src/models/user.rs`, `src/models/mod.rs`, `src/app.rs`, `src/routes/web.rs`
- Modify: `database/seeders/mod.rs`
- Create: `database/migrations/2026_12_07_000002_create_store_settings_table.rs`, `src/models/store_setting.rs`
- Create: `database/migrations/2026_12_07_000001_add_role_to_users_table.rs`
- Create: `src/http/handlers/auth.rs`, `src/http/handlers/dashboard.rs`, `resources/js/pages/Auth/Login.tsx`, `resources/js/pages/Dashboard/Index.tsx`
- Create: `resources/js/layouts/AppLayout.tsx`, `resources/js/components/Sidebar.tsx`, `resources/js/components/Topbar.tsx`
- Modify: `src/http/handlers/mod.rs`, `resources/js/pages/Error.tsx`, `resources/css/app.css`
- Test: `tests/auth.rs`, `tests/seeding.rs`

**Interfaces:**
- Produces `UserRole::{Admin, Cashier}` and a `User.role` field used by every later policy.
- Produces `auth::show_login`, `auth::login`, and `auth::logout` route handlers using the framework session guard and `laravel::hash::Password`.
- Produces an authenticated `AppLayout` that receives the current user and role and renders only allowed navigation links.
- Cashier requests to admin routes are denied server-side regardless of frontend navigation.

- [ ] **Step 1: Write failing auth/seed tests.** In `tests/auth.rs`, assert guests are redirected to `/login`, valid admin credentials authenticate and reach `/dashboard`, cashier credentials redirect to `/pos`, invalid credentials remain guests, the sixth failed attempt is throttled within one minute per normalized email/IP, logout clears authentication, and cashiers cannot view `/dashboard`. In `tests/seeding.rs`, assert demo seeding is blocked outside `local`, requires all six `POS_ADMIN_*`/`POS_CASHIER_*` values, and creates no account with a built-in password.
- [ ] **Step 2: Run the focused tests.** Run `cargo test auth` and `cargo test seeding`; expected: failures because auth routes/dashboard are absent and the seeder lacks credential checks.
- [ ] **Step 3: Implement MySQL config, base settings, seeded accounts, and role-aware auth.** Enable `database-mysql` while retaining `database-postgres` for existing local environment compatibility. Set `.env.example` to `APP_NAME=KasirLite`, MySQL, and the six blank POS account environment keys. Add a role column and enum on `User`; create the minimal singleton settings model/table with store name/address/phone, IDR, 0% tax, 80mm receipt, and low-stock defaults. Seed the default settings row and local admin/cashier accounts only when `APP_ENV=local` and all six explicit account values are configured; return an explicit error for unsupported production seeding or partial credentials. Implement a five-failure-per-minute normalized email/IP login throttle, logout, admin-only dashboard access, role-aware post-login redirects, and reusable admin/cashier route authorization using framework APIs.
- [ ] **Step 4: Add authenticated shell and login page.** Build the shared responsive navigation and profile/logout controls; make route pages use the shell without changing the existing Inertia entrypoint.
- [ ] **Step 5: Run tests and type checks.** Run `cargo test auth`, `cargo test seeding`, `cargo test welcome`, and `npm run types:check`; expected: authentication works, cashiers cannot access the dashboard, no default credentials are created, and the starter page still renders.

## Task 2: Categories, Products, and User Management

**Files:**
- Create: `database/migrations/2026_12_07_000003_create_categories_table.rs`, `database/migrations/2026_12_07_000004_create_products_table.rs`
- Create: `src/models/category.rs`, `src/models/product.rs`
- Modify: `src/models/mod.rs`, `src/routes/web.rs`, `src/http/handlers/mod.rs`, `database/seeders/mod.rs`
- Create: `src/http/handlers/categories.rs`, `src/http/handlers/products.rs`, `src/http/handlers/users.rs`
- Create: `resources/js/pages/Categories/Index.tsx`, `resources/js/pages/Categories/Form.tsx`
- Create: `resources/js/pages/Products/Index.tsx`, `resources/js/pages/Products/Form.tsx`, `resources/js/pages/Products/Show.tsx`
- Create: `resources/js/pages/Users/Index.tsx`, `resources/js/pages/Users/Form.tsx`
- Test: `tests/catalog.rs`, `tests/users.rs`, `tests/authorization.rs`

**Interfaces:**
- Produces category and product models with exact `Decimal` purchase/selling prices, optional barcode/image, unit, status, stock count, and minimum stock.
- Product and category CRUD handlers accept typed validated inputs and return paginated/filterable Inertia props.
- Produces admin-only user CRUD; user serialization never includes password hashes or remember tokens.
- Product deletion deactivates/archives it so it is removed from active catalog views without breaking references; categories in use cannot be deleted.

- [ ] **Step 1: Write failing catalog/access tests.** In `tests/catalog.rs`, assert admin product/category create-update-list flows, duplicate SKU and barcode rejection, category deletion rejection when associated, product deletion deactivates it, search/filter behavior, and invalid price validation. Include an upload test for an accepted image and a rejected non-image. In `tests/users.rs`, assert admin user create/update/disable and cashier denial. In `tests/authorization.rs`, assert cashiers get forbidden responses for `/products` and `/users`.
- [ ] **Step 2: Run the focused tests.** Run `cargo test catalog`, `cargo test users`, and `cargo test authorization`; expected: catalog/user routes are absent and role restrictions fail.
- [ ] **Step 3: Implement catalog schema, models, and demo catalog seed.** Create one migration per table with unique nullable barcode/SKU constraints, category foreign key, exact monetary columns, stock/minimum-stock fields, status, timestamps, and indexes for lookup/filter columns. Add model factories and realistic sample categories/products to the guarded local seeder. Extend `tests/seeding.rs` to assert the local seed contains those sample records.
- [ ] **Step 4: Implement admin CRUD and upload validation.** Add category/product resource handlers with validated search, category/status filters, allow-listed sorting, deterministic pagination, duplicate checks, safe local image storage, and referentially safe delete behavior. Add admin user list/create/update/disable handlers.
- [ ] **Step 5: Build catalog and user pages.** Add paginated tables, filters, forms, image preview/upload, stock status, profit margin, confirmations, empty/loading/error states, and admin-only user forms.
- [ ] **Step 6: Run tests and type checks.** Run `cargo test catalog`, `cargo test users`, `cargo test authorization`, and `npm run types:check`; expected: CRUD, validation, upload, deletion constraints, and role access pass.

## Task 3: Transaction Schema and Safe Checkout

**Files:**
- Create: `database/migrations/2026_12_07_000005_create_transactions_table.rs`, `database/migrations/2026_12_07_000006_create_transaction_items_table.rs`, `database/migrations/2026_12_07_000007_create_payments_table.rs`, `database/migrations/2026_12_07_000008_create_inventory_movements_table.rs`
- Create: `src/models/transaction.rs`, `src/models/inventory_movement.rs`
- Create: `src/actions/mod.rs`, `src/actions/checkout.rs`
- Modify: `src/lib.rs` to add `pub mod actions;`
- Modify: `src/models/mod.rs`, `src/routes/web.rs`, `src/http/handlers/mod.rs`
- Create: `src/http/handlers/pos.rs`
- Create: `tests/pos.rs`

**Interfaces:**
- `CheckoutLine { product_id: u64, quantity: u32 }`.
- `CheckoutInput { lines: Vec<CheckoutLine>, discount: Decimal, payment_method: PaymentMethod, cash_received: Option<Decimal>, idempotency_key: String }`.
- `pub async fn checkout(input: CheckoutInput, cashier_id: u64) -> laravel::Result<Transaction>` in `src/actions/checkout.rs`.
- `PaymentMethod` supports exactly `Cash`, `BankTransfer`, `Qris`, and `Other`.
- `StoreSetting.tax_percentage` defaults to exact decimal zero; checkout reads it from the persisted settings row.
- `Transaction` exposes immutable item snapshots for product name/SKU/unit selling price/unit cost/quantity/subtotal, subtotal, discount, tax, total, cashier, status, and unique transaction number.
- Transaction number is `TRX-` followed by the persisted ID padded to eight digits.
- The database enforces a unique idempotency key; retry with the same key returns the already-created transaction without repeating stock or payment writes.

- [ ] **Step 1: Write failing checkout tests.** In `tests/pos.rs`, test an exact successful total (two items at Rp 10,000, Rp 1,000 discount, zero tax => Rp 19,000), correct cash change, non-cash payment recorded for exactly the payable total, rejection of cash received for non-cash, tax rounding (Rp 10,005 at 11% => Rp 1,101 tax), insufficient stock, zero/negative quantities, excessive discount, insufficient cash, invalid payment data, duplicate idempotency key, and concurrent checkout for limited stock. Assert all failed cases leave no transaction/item/payment/movement and do not change stock.
- [ ] **Step 2: Run the focused tests.** Run `cargo test pos`; expected: failures because checkout models/action/routes are absent.
- [ ] **Step 3: Implement transaction models and migrations.** Create separate MySQL-safe migrations for transactions, transaction items, payments, and inventory movements. Store one payment per sale, unique idempotency key, historical product name/SKU/prices/cost, exact totals, cashier, timestamps, and indexed date/status/method fields. Allow the transaction number to be temporarily null within checkout, then persist its unique `TRX-{id:08}` value before commit.
- [ ] **Step 4: Implement `checkout`.** In one `db::transaction`, return the existing transaction for a duplicate key; load and lock each product row with documented `lock_for_update`; reject insufficient stock; calculate subtotal, fixed discount, configured tax, payable, and change on the server; write transaction, items, payment, stock decrements, and matching movement rows. After insert, set the unique `TRX-{id:08}` transaction number before commit. Keep all writes rollback-safe and keep side effects outside the transaction.
- [ ] **Step 5: Add POS catalog and checkout handlers.** Add authenticated product search by name/SKU/barcode and category, plus a validated checkout `store` handler that calls `checkout` and redirects to the receipt/transaction detail.
- [ ] **Step 6: Run checkout tests.** Run `cargo test pos`; expected: successful exact totals, duplicate requests are idempotent, concurrent checkout cannot oversell, and every failure rolls back all writes.

## Task 4: POS, Checkout, and Printable Receipts

**Files:**
- Create: `resources/js/pages/Pos/Index.tsx`, `resources/js/pages/Transactions/Receipt.tsx`
- Create: `src/http/handlers/receipts.rs`
- Modify: `src/http/handlers/mod.rs`, `src/routes/web.rs`
- Create: `resources/js/components/ProductSearch.tsx`, `resources/js/components/Cart.tsx`, `resources/js/components/PaymentForm.tsx`
- Modify: `resources/js/layouts/AppLayout.tsx`, `resources/css/app.css`
- Test: `tests/pos.rs` (HTTP/Inertia receipt cases), frontend type-check/build

**Interfaces:**
- POS page receives `products`, `categories`, `filters`, and a server-generated checkout URL.
- Cart submits only product IDs, quantities, discount, payment method/cash received, and a client-generated idempotency key; never submit authoritative prices or totals.
- Receipt page receives the persisted transaction, item/payment snapshots, cashier, and store settings.

- [ ] **Step 1: Add failing receipt response assertions.** Assert a completed sale renders transaction number, saved item snapshots, payment details, tax, change, and receipt paper setting; assert receipt routes enforce cashier ownership/admin access.
- [ ] **Step 2: Run the focused receipt tests.** Run `cargo test pos`; expected: receipt page and authorization assertions fail.
- [ ] **Step 3: Implement the POS interface.** Create responsive catalog/cart layout with search, category filters, quantity controls, stock limits, clear cart, fixed-amount discount, payment options, cash/change preview, loading/validation feedback, and submit idempotency key. Treat server response as authoritative.
- [ ] **Step 4: Implement receipt and print layouts.** Render persisted sale data only, including the saved tax amount; add 58mm/80mm thermal widths, print-only CSS, and reprint navigation without app chrome.
- [ ] **Step 5: Run tests and frontend checks.** Run `cargo test pos`, `npm run types:check`, and `npm run build`; expected: receipt data is saved-data-backed and UI builds.

## Task 5: Inventory Overview and Adjustments

**Files:**
- Create: `src/actions/stock_adjustment.rs`, `src/http/handlers/inventory.rs`
- Modify: `src/actions/mod.rs`, `src/routes/web.rs`, `src/http/handlers/mod.rs`
- Create: `resources/js/pages/Inventory/Index.tsx`, `resources/js/pages/Inventory/Adjust.tsx`
- Create: `tests/inventory.rs`

**Interfaces:**
- `StockAdjustmentInput { product_id: u64, movement_type: StockAdjustmentType, quantity: u32, notes: String }`.
- `pub async fn adjust_stock(input: StockAdjustmentInput, user_id: u64) -> laravel::Result<InventoryMovement>` in `src/actions/stock_adjustment.rs`.
- `StockAdjustmentType` supports `StockIn`, `StockOut`, and `SetCount`; quantity is a positive delta for the first two and the new absolute on-hand count for `SetCount`. No operation can produce negative stock.

- [ ] **Step 1: Write failing inventory tests.** Assert admin stock-in/out/adjustment updates product quantity and writes exactly one movement with correct previous/new quantities, actor, notes, and timestamp. Assert stock-out below zero and cashier access are rejected without writes.
- [ ] **Step 2: Run the focused tests.** Run `cargo test inventory`; expected: missing handlers/action and authorization failures.
- [ ] **Step 3: Implement inventory action and handlers.** Lock product row, validate resulting stock, write movement and stock update atomically, and provide low-stock and movement filters with deterministic pagination.
- [ ] **Step 4: Build inventory screens.** Add current stock, low-stock indicators, movement history, adjustment form, and explicit success/error feedback.
- [ ] **Step 5: Run inventory tests and frontend type-check.** Run `cargo test inventory` and `npm run types:check`; expected: every stock change is auditable.

## Task 6: Transaction History and Full Refunds

**Files:**
- Create: `database/migrations/2026_12_07_000009_create_refunds_table.rs`
- Modify: `src/models/transaction.rs`, `src/models/mod.rs`, `src/routes/web.rs`, `src/http/handlers/mod.rs`
- Modify: `src/actions/mod.rs` to add `pub mod refund_transaction;`
- Create: `src/actions/refund_transaction.rs`, `src/http/handlers/transactions.rs`
- Create: `resources/js/pages/Transactions/Index.tsx`, `resources/js/pages/Transactions/Show.tsx`
- Create: `tests/transactions.rs`, `tests/authorization.rs`

**Interfaces:**
- `pub async fn refund_transaction(transaction_id: u64, admin_id: u64, reason: String) -> laravel::Result<Refund>` in `src/actions/refund_transaction.rs`.
- Refund is full-transaction only, admin-only, and unique per transaction. It retains the original sale/payment and creates an immutable refund record plus one reversal movement per item.
- Cashier transaction queries are scoped to their own `cashier_id`; admins can filter all transactions.

- [ ] **Step 1: Write failing history/refund tests.** In `tests/transactions.rs`, assert searchable/date-filtered list/details, admin full refund creates the refund record and restores each product once, repeat refund is rejected, and original transaction/item/payment records remain unchanged. In `tests/authorization.rs`, assert a cashier cannot view another cashier's transaction.
- [ ] **Step 2: Run focused tests.** Run `cargo test transactions` and `cargo test authorization`; expected: missing routes and refund behavior fail.
- [ ] **Step 3: Implement transaction history and refunds.** Add indexed date/status/payment filters and detail props. In one transaction, lock the sale and items/products, reject an already-refunded sale, create refund metadata, update sale status, and write inventory reversal movements with no hard deletes.
- [ ] **Step 4: Build transaction pages.** Add list/search/date filters, detail and receipt reprint, admin refund confirmation/reason, status badges, and cashier-scoped views.
- [ ] **Step 5: Run focused tests and type-check.** Run `cargo test transactions`, `cargo test authorization`, and `npm run types:check`; expected: role isolation and exactly-once reversal pass.

## Task 7: Dashboard and Reports

**Files:**
- Modify: `src/http/handlers/dashboard.rs`; create `src/http/handlers/reports.rs`
- Modify: `src/routes/web.rs`, `src/http/handlers/mod.rs`
- Modify: `resources/js/pages/Dashboard/Index.tsx`; create `resources/js/pages/Reports/Index.tsx`
- Create: `resources/js/components/SalesChart.tsx`, `resources/js/components/ReportTable.tsx`
- Create: `tests/reports.rs`

**Interfaces:**
- Dashboard and report handlers return aggregated database values for the requested date range, including revenue, transaction count, items sold, low-stock count, best sellers, and daily activity.
- Report props distinguish gross revenue, discounts, tax, refunds, net revenue, and estimated gross profit; product profit uses item cost snapshots.
- CSV export uses the same validated filters and calculations as the report view.

- [ ] **Step 1: Write failing report tests.** Test daily/weekly/monthly/custom date filters in `Asia/Jakarta`, start/end boundaries, empty ranges, refund exclusion from net revenue, discount/tax separation, product sales and best sellers, inventory report values, estimated gross profit from cost snapshots, payment breakdown, and CSV rows.
- [ ] **Step 2: Run the focused tests.** Run `cargo test reports`; expected: report routes and aggregations are absent.
- [ ] **Step 3: Implement report queries and handlers.** Build business-day boundaries in `Asia/Jakarta` with the framework's bundled Jiff time APIs, convert them to UTC instants for timestamp queries, and aggregate persisted transactions/items/payments/refunds/current inventory with allow-listed report dimensions, exact decimal sums, and deterministic ordering.
- [ ] **Step 4: Build dashboard/reports.** Add date filters, summary cards, SVG/CSS charts, detailed tables, CSV download, print styling, and loading/empty/error states.
- [ ] **Step 5: Run report tests and frontend checks.** Run `cargo test reports`, `npm run types:check`, and `npm run build`; expected: all reported totals match fixtures and no production metric is hardcoded.

## Task 8: Store Settings UI, Documentation, and Final Verification

**Files:**
- Create: `database/migrations/2026_12_07_000010_extend_store_settings_table.rs`
- Modify: `src/models/store_setting.rs`
- Create: `src/http/handlers/settings.rs`
- Modify: `src/models/mod.rs`, `src/routes/web.rs`, `src/http/handlers/mod.rs`
- Create: `resources/js/pages/Settings/Index.tsx`
- Modify: `.env.example`, `README.md`, `resources/js/layouts/AppLayout.tsx`, `resources/css/app.css`
- Test: `tests/settings.rs` and full configured test/build/lint suites

**Interfaces:**
- A single settings record stores store identity/contact/logo, IDR currency, tax percentage (default `0`), receipt footer/width, low-stock threshold, and theme preference.
- The settings UI edits the singleton row created in Task 1; no new default credentials or production demo data are introduced.

- [ ] **Step 1: Write failing settings tests.** In `tests/settings.rs`, assert admin can update settings and image, cashier cannot, and the seeded singleton's defaults are returned when no custom values have been saved.
- [ ] **Step 2: Run focused tests.** Run `cargo test settings`; expected: settings handlers and editable fields are absent.
- [ ] **Step 3: Implement settings.** Add the forward migration for logo/footer/theme fields, validated updates, image storage, and the settings page; use the singleton defaults and data from Task 1.
- [ ] **Step 4: Complete responsive and documentation pass.** Ensure mobile navigation, forms, tables, receipt print widths, and dashboard/report empty states are coherent; document MySQL setup, migrations/seeding, demo account environment variables, available commands, normalized tables/relationships, and integrity invariants in README.
- [ ] **Step 5: Run final verification.** Run `cargo fmt --check`, `cargo test`, `cargo clippy --all-targets`, `npm run types:check`, `npm run check`, and `npm run build`; expected: all pass with MySQL configured, and no secret/default password is committed.

## Dependency Order

Task 1 precedes every task. Task 2 precedes checkout. Task 3 precedes Task 4.
Task 3 precedes Tasks 5, 6, and 7. Task 5 precedes Task 6. Task 6 precedes
reports in Task 7. Task 8 integrates settings with POS, receipts, and reports
and is the final verification gate.
