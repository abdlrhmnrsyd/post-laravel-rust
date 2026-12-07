import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';

import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';

type TransactionStatus = 'completed' | 'refunded';

interface Transaction {
    id: number;
    transaction_number: string | null;
    cashier_id: number;
    status: TransactionStatus;
    subtotal: string | number;
    discount_amount: string | number;
    tax_amount: string | number;
    total: string | number;
    created_at: string;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    transactions: Paginator<Transaction>;
    cashier_names: Record<string, string>;
    filters: {
        search: string | null;
        status: TransactionStatus | null;
        paymentMethod: string | null;
        fromDate: string | null;
        toDate: string | null;
    };
    is_admin: boolean;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

function formatDate(value: string) {
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
    }).format(new Date(value));
}

export default function TransactionsIndex({ transactions, cashier_names, filters, is_admin }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [paymentMethod, setPaymentMethod] = useState(filters.paymentMethod ?? '');
    const [fromDate, setFromDate] = useState(filters.fromDate ?? '');
    const [toDate, setToDate] = useState(filters.toDate ?? '');

    useEffect(() => {
        setSearch(filters.search ?? '');
        setStatus(filters.status ?? '');
        setPaymentMethod(filters.paymentMethod ?? '');
        setFromDate(filters.fromDate ?? '');
        setToDate(filters.toDate ?? '');
    }, [filters.search, filters.status, filters.paymentMethod, filters.fromDate, filters.toDate]);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/transactions',
            {
                search: search.trim(),
                status,
                payment_method: paymentMethod,
                from_date: fromDate,
                to_date: toDate,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    }

    return (
        <AppLayout>
            <Head title={is_admin ? 'Transaksi' : 'Transaksi Saya'} />
            <section className="space-y-7">
                <header className="flex flex-col justify-between gap-4 border-b border-[#173b32]/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-emerald-800">
                            {is_admin ? 'Penjualan · Riwayat toko' : 'Penjualan · Riwayat pribadi'}
                        </p>
                        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            {is_admin ? 'Transaksi' : 'Transaksi saya'}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            Rincian tersimpan mengikuti harga dan pembayaran saat transaksi dibuat.
                        </p>
                    </div>
                    <Link
                        href="/pos"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                    >
                        Penjualan baru <span aria-hidden="true">→</span>
                    </Link>
                </header>

                <form
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded-2xl border border-[#173b32]/10 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_150px_180px_170px_170px_auto]"
                >
                    <label className="sm:col-span-2 xl:col-span-1">
                        <span className="sr-only">Cari nomor transaksi</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari nomor transaksi"
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        />
                    </label>
                    <label>
                        <span className="sr-only">Status</span>
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value as TransactionStatus | '')}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        >
                            <option value="">Semua status</option>
                            <option value="completed">Selesai</option>
                            <option value="refunded">Direfund</option>
                        </select>
                    </label>
                    <label>
                        <span className="sr-only">Metode pembayaran</span>
                        <select
                            value={paymentMethod}
                            onChange={(event) => setPaymentMethod(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        >
                            <option value="">Semua pembayaran</option>
                            <option value="cash">Tunai</option>
                            <option value="qris">QRIS</option>
                            <option value="bank_transfer">Transfer bank</option>
                            <option value="other">Lainnya</option>
                        </select>
                    </label>
                    <label>
                        <span className="sr-only">Dari tanggal</span>
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(event) => setFromDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        />
                    </label>
                    <label>
                        <span className="sr-only">Sampai tanggal</span>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(event) => setToDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        />
                    </label>
                    <button
                        type="submit"
                        className="rounded-xl border border-emerald-900 px-4 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800"
                    >
                        Terapkan
                    </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-[#173b32]/10 bg-white shadow-sm">
                    {transactions.data.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <p className="font-serif text-2xl text-[#173b32]">Belum ada transaksi</p>
                            <p className="mt-2 text-sm text-slate-500">Ubah rentang pencarian atau mulai penjualan baru.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[820px] text-left text-sm">
                                <thead className="bg-[#f4f6f1] text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Transaksi</th>
                                        {is_admin && <th className="px-5 py-3 font-semibold">Kasir</th>}
                                        <th className="px-5 py-3 font-semibold">Waktu</th>
                                        <th className="px-5 py-3 font-semibold">Status</th>
                                        <th className="px-5 py-3 text-right font-semibold">Total</th>
                                        <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {transactions.data.map((transaction) => (
                                        <tr key={transaction.id} className="hover:bg-emerald-50/40">
                                            <td className="px-5 py-4">
                                                <Link
                                                    href={`/transactions/${transaction.id}`}
                                                    className="font-semibold text-emerald-900 hover:underline"
                                                >
                                                    {transaction.transaction_number ?? 'Nomor belum tersedia'}
                                                </Link>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {Number(transaction.discount_amount) > 0 &&
                                                        `Diskon Rp ${money.format(Number(transaction.discount_amount))}`}
                                                </p>
                                            </td>
                                            {is_admin && (
                                                <td className="px-5 py-4 text-slate-600">
                                                    {cashier_names[transaction.cashier_id] ?? `Kasir #${transaction.cashier_id}`}
                                                </td>
                                            )}
                                            <td className="px-5 py-4 text-slate-600">{formatDate(transaction.created_at)}</td>
                                            <td className="px-5 py-4">
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${transaction.status === 'refunded' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-900'}`}>
                                                    {transaction.status === 'refunded' ? 'Direfund' : 'Selesai'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right font-bold tabular-nums text-[#173b32]">
                                                Rp {money.format(Number(transaction.total))}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <Link href={`/transactions/${transaction.id}`} className="font-semibold text-emerald-800 hover:underline">
                                                    Detail
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="border-t border-slate-100 px-5 py-4"><Pagination links={transactions.links} /></div>
                </div>
            </section>
        </AppLayout>
    );
}
