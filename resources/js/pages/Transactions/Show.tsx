import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '../../layouts/AppLayout';

type TransactionStatus = 'completed' | 'refunded';
type PaymentMethod = 'cash' | 'bank_transfer' | 'qris' | 'other';

interface Transaction {
    id: number;
    transaction_number: string | null;
    status: TransactionStatus;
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
    payment_method: PaymentMethod;
    amount: string | number;
    cash_received: string | number | null;
    change_amount: string | number;
}

interface Refund {
    reason: string;
    amount: string | number;
    created_at: string;
    admin_name: string;
}

interface Props {
    transaction: Transaction;
    items: Item[];
    payment: Payment;
    cashier: { id: number; name: string };
    refund: Refund | null;
    is_admin: boolean;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const paymentLabels: Record<PaymentMethod, string> = {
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

export default function TransactionsShow({ transaction, items, payment, cashier, refund, is_admin }: Props) {
    const form = useForm({ reason: '' });

    function submitRefund(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (window.confirm('Refund seluruh transaksi ini dan kembalikan stok? Tindakan ini tidak dapat dibatalkan.')) {
            form.post(`/transactions/${transaction.id}/refund`);
        }
    }

    return (
        <AppLayout>
            <Head title={transaction.transaction_number ?? 'Detail transaksi'} />
            <section className="mx-auto max-w-5xl space-y-6">
                <header className="flex flex-col justify-between gap-4 border-b border-[#173b32]/10 pb-5 sm:flex-row sm:items-end">
                    <div>
                        <Link href="/transactions" className="text-sm font-semibold text-emerald-800 hover:text-emerald-950">
                            ← Riwayat transaksi
                        </Link>
                        <p className="mt-5 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-emerald-800">Rincian penjualan</p>
                        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            {transaction.transaction_number ?? 'Transaksi'}
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">{formatDate(transaction.created_at)} · Kasir {cashier.name}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <span className={`self-center rounded-full px-3 py-1.5 text-xs font-bold ${transaction.status === 'refunded' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-900'}`}>
                            {transaction.status === 'refunded' ? 'Direfund' : 'Selesai'}
                        </span>
                        <Link
                            href={`/transactions/${transaction.id}/receipt`}
                            className="rounded-xl border border-emerald-900 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50"
                        >
                            Lihat / cetak struk
                        </Link>
                    </div>
                </header>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
                    <section className="overflow-hidden rounded-2xl border border-[#173b32]/10 bg-white shadow-sm">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="font-serif text-2xl text-[#173b32]">Barang terjual</h2>
                            <p className="mt-1 text-xs text-slate-500">Snapshot produk saat transaksi dibuat</p>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {items.map((item, index) => (
                                <div key={`${item.product_name}-${index}`} className="flex items-start justify-between gap-4 px-5 py-4">
                                    <div>
                                        <p className="font-semibold text-slate-900">{item.product_name}</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {item.sku_snapshot || 'Tanpa SKU'} · {item.quantity} {item.unit} × Rp {money.format(Number(item.unit_price))}
                                        </p>
                                    </div>
                                    <p className="shrink-0 font-semibold tabular-nums text-[#173b32]">Rp {money.format(Number(item.subtotal))}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <aside className="space-y-5">
                        <section className="rounded-2xl border border-[#173b32]/10 bg-white p-5 shadow-sm">
                            <h2 className="font-serif text-2xl text-[#173b32]">Pembayaran</h2>
                            <dl className="mt-4 space-y-3 text-sm">
                                <div className="flex justify-between gap-4 text-slate-600">
                                    <dt>Metode</dt><dd className="font-medium text-slate-900">{paymentLabels[payment.payment_method]}</dd>
                                </div>
                                <div className="flex justify-between gap-4 text-slate-600">
                                    <dt>Subtotal</dt><dd className="tabular-nums">Rp {money.format(Number(transaction.subtotal))}</dd>
                                </div>
                                <div className="flex justify-between gap-4 text-slate-600">
                                    <dt>Diskon</dt><dd className="tabular-nums">− Rp {money.format(Number(transaction.discount_amount))}</dd>
                                </div>
                                <div className="flex justify-between gap-4 text-slate-600">
                                    <dt>Pajak</dt><dd className="tabular-nums">Rp {money.format(Number(transaction.tax_amount))}</dd>
                                </div>
                                <div className="flex justify-between gap-4 border-t border-dashed border-slate-300 pt-3 font-bold text-[#173b32]">
                                    <dt>Total</dt><dd className="tabular-nums">Rp {money.format(Number(transaction.total))}</dd>
                                </div>
                                {payment.cash_received !== null && (
                                    <>
                                        <div className="flex justify-between gap-4 text-slate-600">
                                            <dt>Tunai diterima</dt><dd className="tabular-nums">Rp {money.format(Number(payment.cash_received))}</dd>
                                        </div>
                                        <div className="flex justify-between gap-4 text-emerald-900">
                                            <dt>Kembalian</dt><dd className="font-semibold tabular-nums">Rp {money.format(Number(payment.change_amount))}</dd>
                                        </div>
                                    </>
                                )}
                            </dl>
                        </section>

                        {refund ? (
                            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
                                <p className="text-xs font-bold uppercase tracking-[0.15em] text-rose-800">Refund penuh</p>
                                <p className="mt-2 font-semibold text-rose-950">Rp {money.format(Number(refund.amount))}</p>
                                <p className="mt-2 text-sm leading-6 text-rose-900">{refund.reason}</p>
                                <p className="mt-3 text-xs text-rose-800">Oleh {refund.admin_name} · {formatDate(refund.created_at)}</p>
                            </section>
                        ) : is_admin ? (
                            <form onSubmit={submitRefund} className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
                                <p className="text-xs font-bold uppercase tracking-[0.15em] text-rose-800">Tindakan admin</p>
                                <h2 className="mt-1 font-serif text-2xl text-slate-900">Refund seluruh transaksi</h2>
                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                    Transaksi dan pembayaran asli tetap tersimpan. Stok akan dikembalikan dengan catatan audit.
                                </p>
                                <label className="mt-4 block text-sm font-semibold text-slate-800">
                                    Alasan refund
                                    <textarea
                                        required
                                        minLength={3}
                                        maxLength={500}
                                        rows={3}
                                        value={form.data.reason}
                                        onChange={(event) => form.setData('reason', event.target.value)}
                                        className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-rose-700 focus:ring-4 focus:ring-rose-700/10"
                                    />
                                    {form.errors.reason && <span className="mt-1 block text-xs text-rose-700">{form.errors.reason}</span>}
                                </label>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="mt-4 w-full rounded-xl border border-rose-700 px-4 py-3 text-sm font-bold text-rose-800 transition hover:bg-rose-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:opacity-50"
                                >
                                    {form.processing ? 'Menyimpan refund…' : 'Refund transaksi'}
                                </button>
                            </form>
                        ) : null}
                    </aside>
                </div>
            </section>
        </AppLayout>
    );
}
