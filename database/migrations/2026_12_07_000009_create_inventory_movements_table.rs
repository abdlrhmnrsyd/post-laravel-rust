use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("inventory_movements", |table| {
            table.id();
            table
                .foreign_id("product_id")
                .constrained()
                .restrict_on_delete();
            table
                .foreign_id("user_id")
                .constrained()
                .restrict_on_delete();
            table.string("movement_type");
            table.integer("quantity");
            table.integer("previous_stock");
            table.integer("new_stock");
            table.string("notes").nullable();
            table.timestamps();

            table.index(["product_id", "created_at"]);
            table.index(["user_id", "created_at"]);
            table.check("inventory_movements_quantity_positive", db::col("quantity").gt(0));
            table.check("inventory_movements_previous_nonnegative", db::col("previous_stock").ge(0));
            table.check("inventory_movements_new_nonnegative", db::col("new_stock").ge(0));
        })
        .await
}
