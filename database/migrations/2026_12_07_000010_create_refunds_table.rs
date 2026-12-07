use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("refunds", |table| {
            table.id();
            table
                .foreign_id("transaction_id")
                .unique()
                .constrained()
                .restrict_on_delete();
            table
                .foreign_id("admin_id")
                .references("users")
                .restrict_on_delete();
            table.string("reason");
            table.decimal("amount", 14, 2);
            table.timestamps();

            table.index(["admin_id", "created_at"]);
        })
        .await
}
