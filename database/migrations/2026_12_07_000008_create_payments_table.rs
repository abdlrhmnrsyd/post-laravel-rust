use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("payments", |table| {
            table.id();
            table
                .foreign_id("transaction_id")
                .unique()
                .constrained()
                .cascade_on_delete();
            table.string("payment_method");
            table.decimal("amount", 14, 2);
            table.decimal("cash_received", 14, 2).nullable();
            table.decimal("change_amount", 14, 2).default(0);
            table.timestamps();
        })
        .await
}
