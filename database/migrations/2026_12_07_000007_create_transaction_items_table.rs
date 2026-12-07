use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("transaction_items", |table| {
            table.id();
            table
                .foreign_id("transaction_id")
                .constrained()
                .cascade_on_delete();
            table
                .foreign_id("product_id")
                .constrained()
                .restrict_on_delete();
            table.string("product_name");
            table.string("sku_snapshot").nullable();
            table.string("unit");
            table.decimal("unit_price", 14, 2);
            table.decimal("unit_cost", 14, 2);
            table.integer("quantity");
            table.decimal("subtotal", 14, 2);
            table.timestamps();

            table.index(["transaction_id", "id"]);
            table.check("transaction_items_quantity_positive", db::col("quantity").gt(0));
        })
        .await
}
