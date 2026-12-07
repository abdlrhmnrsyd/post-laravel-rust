import { Head, Link } from '@inertiajs/react';

interface Transaction {
    transaction_number: string;
    subtotal: string | number;
    discount_amount: string | number;
    tax_amount: string | number;
    total: string | number;
    created_at: string;
}

interface Item {
    product_name: string;
    sku_snapshot: string | null;
    unit: string;
    unit_price: string | number;
    quantity: number;
    subtotal: string | number;
}

interface Payment {
    payment_method: 'cash' | 'bank_transfer' | 'qris' | 'other';
    amount: string | number;
    cash_received: string | number | null;
    change_amount: string | number;
}

interface Props {
    transaction: Transaction;
    items: Item[];
    payment: Payment;
    cashier: { name: string };
    settings: {
        store_name: string;
        store_address: string;
        store_phone: string | null;
        receipt_width: number;
    };
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const paymentLabels: Record<Payment['payment_method'], string> = {
    cash: 'Tunai',
    bank_transfer: 'Transfer bank',
    qris: 'QRIS',
    other: 'Lainnya',
};

function formatDate(value: string) {
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
    }).format(new Date(value));
}

export default function Receipt({ transaction, items, payment, cashier, settings }: Props) {
    const paperWidth = settings.receipt_width === 58 ? 58 : 80;

    return (
        <>
            <Head title={`Struk ${transaction.transaction_number}`} />
            <main className="min-h-screen bg-[#f1f3ee] px-4 py-8 text-slate-900 sm:px-6">
                <div className="receipt-actions mx-auto mb-5 flex max-w-[80mm] items-center justify-between gap-3">
                    <Link
                        href="/pos"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        ← Kasir POS
                    </Link>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="rounded-lg bg-[#173b32] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                    >
                        Cetak struk
                    </button>
                </div>

                <article
                    data-receipt-width={paperWidth}
                    className={`receipt-paper mx-auto w-full rounded-sm bg-white px-5 py-7 shadow-lg sm:px-7 ${paperWidth === 58 ? 'max-w-[58mm]' : 'max-w-[80mm]'}`}
                >
                    <header className="border-b border-dashed border-slate-300 pb-5 text-center">
                        <p className="font-serif text-2xl font-semibold tracking-tight text-[#173b32]">
                            {settings.store_name}
                        </p>
                        {settings.store_address && (
                            <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-600">
                                {settings.store_address}
                            </p>
                        )}
                        {settings.store_phone && <p className="mt-1 text-xs text-slate-600">{settings.store_phone}</p>}
                        <div className="mt-4 rounded-lg bg-[#f4f6f1] px-3 py-2 text-left text-xs leading-5">
                            <div className="flex justify-between gap-3">
                                <span className="text-slate-500">No. transaksi</span>
                                <span className="font-bold tabular-nums text-[#173b32]">
                                    {transaction.transaction_number}
                                </span>
                            </div>
                            <div className="mt-1 flex justify-between gap-3">
                                <span className="text-slate-500">Waktu</span>
                                <span className="text-right">{formatDate(transaction.created_at)}</span>
                            </div>
                            <div className="mt-1 flex justify-between gap-3">
                                <span className="text-slate-500">Kasir</span>
                                <span className="text-right">{cashier.name}</span>
                            </div>
                        </div>
                    </header>

                    <section aria-label="Rincian produk" className="border-b border-dashed border-slate-300 py-4">
                        <ul className="space-y-4">
                            {items.map((item, index) => (
                                <li key={`${item.product_name}-${index}`} className="text-xs">
                                    <p className="font-semibold leading-5 text-slate-900">{item.product_name}</p>
                                    {item.sku_snapshot && (
                                        <p className="text-[0.68rem] text-slate-500">{item.sku_snapshot}</p>
                                    )}
                                    <div className="mt-1 flex justify-between gap-3 text-slate-600">
                                        <span>
                                            {item.quantity} {item.unit} × Rp {money.format(Number(item.unit_price))}
                                        </span>
                                        <span className="font-semibold tabular-nums text-slate-900">
                                            Rp {money.format(Number(item.subtotal))}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section
                        aria-label="Total pembayaran"
                        className="space-y-2 border-b border-dashed border-slate-300 py-4 text-xs"
                    >
                        <div className="flex justify-between gap-3 text-slate-600">
                            <span>Subtotal</span>
                            <span className="tabular-nums">Rp {money.format(Number(transaction.subtotal))}</span>
                        </div>
                        {Number(transaction.discount_amount) > 0 && (
                            <div className="flex justify-between gap-3 text-slate-600">
                                <span>Diskon</span>
                                <span className="tabular-nums">
                                    − Rp {money.format(Number(transaction.discount_amount))}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between gap-3 text-slate-600">
                            <span>Pajak</span>
                            <span className="tabular-nums">Rp {money.format(Number(transaction.tax_amount))}</span>
                        </div>
                        <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 text-sm font-bold text-[#173b32]">
                            <span>Total</span>
                            <span className="font-serif text-xl tabular-nums">
                                Rp {money.format(Number(transaction.total))}
                            </span>
                        </div>
                    </section>

                    <section className="space-y-2 py-4 text-xs">
                        <div className="flex justify-between gap-3 text-slate-600">
                            <span>Metode pembayaran</span>
                            <span className="font-medium text-slate-900">{paymentLabels[payment.payment_method]}</span>
                        </div>
                        <div className="flex justify-between gap-3 text-slate-600">
                            <span>Dibayar</span>
                            <span className="tabular-nums text-slate-900">
                                Rp {money.format(Number(payment.amount))}
                            </span>
                        </div>
                        {payment.cash_received !== null && (
                            <>
                                <div className="flex justify-between gap-3 text-slate-600">
                                    <span>Tunai diterima</span>
                                    <span className="tabular-nums text-slate-900">
                                        Rp {money.format(Number(payment.cash_received))}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-3 font-semibold text-emerald-900">
                                    <span>Kembalian</span>
                                    <span className="tabular-nums">
                                        Rp {money.format(Number(payment.change_amount))}
                                    </span>
                                </div>
                            </>
                        )}
                    </section>

                    <footer className="border-t border-dashed border-slate-300 pt-4 text-center">
                        <p className="font-serif text-lg text-[#173b32]">Terima kasih</p>
                        <p className="mt-1 text-[0.68rem] text-slate-500">Simpan struk ini sebagai bukti pembayaran.</p>
                    </footer>
                </article>
            </main>
        </>
    );
}
