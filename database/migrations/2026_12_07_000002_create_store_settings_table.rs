use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("store_settings", |table| {
            table.id();
            table.string("store_name").default("KasirLite");
            table.string("store_address").default("");
            table.string("store_phone").nullable();
            table.string("currency").default("IDR");
            table.decimal("tax_percentage", 5, 2).default(0);
            table.integer("receipt_width").default(80);
            table.integer("low_stock_threshold").default(5);
            table.timestamps();
        })
        .await
}
