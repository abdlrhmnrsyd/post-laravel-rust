use laravel::db::{self, AnyTransaction};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("products", |table| {
            table.id();
            table
                .foreign_id("category_id")
                .nullable()
                .references("categories")
                .null_on_delete();
            table.string("name");
            table.string("sku").nullable().unique();
            table.string("barcode").nullable().unique();
            table.string("unit").default("unit");
            table.decimal("purchase_price", 12, 2);
            table.decimal("selling_price", 12, 2);
            table.integer("stock_quantity").default(0);
            table.integer("min_stock").default(0);
            table.string("image_path").nullable();
            table.boolean("is_active").default(true);
            table.timestamps();

            table.index(["is_active", "name"]);
            table.index(["category_id", "is_active"]);
            table.check("products_purchase_price_nonnegative", db::col("purchase_price").ge(0));
            table.check("products_selling_price_nonnegative", db::col("selling_price").ge(0));
            table.check("products_stock_nonnegative", db::col("stock_quantity").ge(0));
            table.check("products_min_stock_nonnegative", db::col("min_stock").ge(0));
        })
        .await
}
