use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("store_settings", |table| {
            table.string("logo_path").nullable();
            table
                .string("receipt_footer")
                .default("Terima kasih telah berbelanja.");
            table.string("theme_preference").default("light");
        })
        .await
}
