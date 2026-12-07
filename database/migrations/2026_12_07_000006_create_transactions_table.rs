use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("transactions", |table| {
            table.id();
            table
                .foreign_id("cashier_id")
                .references("users")
                .restrict_on_delete();
            table.string("transaction_number").nullable().unique();
            table.string("idempotency_key").unique();
            table.decimal("subtotal", 14, 2);
            table.decimal("discount_amount", 14, 2);
            table.decimal("tax_amount", 14, 2);
            table.decimal("total", 14, 2);
            table.string("status").default("completed");
            table.timestamps();

            table.index(["cashier_id", "created_at"]);
            table.index(["status", "created_at"]);
        })
        .await
}
