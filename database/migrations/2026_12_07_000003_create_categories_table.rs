use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("categories", |table| {
            table.id();
            table.string("name").unique();
            table.string("description").nullable();
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "name"]);
        })
        .await
}
