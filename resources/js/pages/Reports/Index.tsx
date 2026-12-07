import { Head, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import SalesChart from '../../components/SalesChart';
import AppLayout from '../../layouts/AppLayout';

type ReportPeriod = 'day' | 'week' | 'month' | 'custom';

interface Filters {
    period: ReportPeriod;
    fromDate: string;
    toDate: string;
}

interface ReportSummary {
    gross_revenue: string;
    discounts: string;
    tax_collected: string;
    refunds: string;
    refunded_tax: string;
    net_revenue: string;
    net_tax: string;
    estimated_gross_profit: string;
    transaction_count: number;
    items_sold: number;
    low_stock_count: number;
}

interface BestSeller {
    product_name: string;
    sku_snapshot: string | null;
    quantity_sold: number;
    revenue: string;
}

interface PaymentTotal {
    payment_method: 'cash' | 'bank_transfer' | 'qris' | 'other';
    amount: string;
    transaction_count: number;
}

interface DailyActivity {
    date: string;
    sales: string;
    refunds: string;
    transaction_count: number;
}

interface Props {
    data: {
        summary: ReportSummary;
        best_sellers: BestSeller[];
        payment_breakdown: PaymentTotal[];
        daily_activity: DailyActivity[];
    };
    filters: Filters;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const paymentLabels: Record<PaymentTotal['payment_method'], string> = {
    cash: 'Tunai',
    bank_transfer: 'Transfer bank',
    qris: 'QRIS',
    other: 'Lainnya',
};

function formatCurrency(value: string) {
    return `Rp${money.format(Number(value))}`;
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(`${value}T00:00:00`));
}

export default function ReportsIndex({ data, filters }: Props) {
    const [period, setPeriod] = useState(filters.period);
    const [fromDate, setFromDate] = useState(filters.fromDate);
    const [toDate, setToDate] = useState(filters.toDate);

    function queryParams(): Record<string, string> {
        return period === 'custom' ? { period, from_date: fromDate, to_date: toDate } : { period };
    }

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get('/reports', queryParams(), { preserveScroll: true, replace: true });
    }

    const exportUrl = `/reports/export.csv?${new URLSearchParams(queryParams()).toString()}`;
    const summaryCards = [
        { label: 'Pendapatan bersih', value: formatCurrency(data.summary.net_revenue), accent: true },
        { label: 'Omzet kotor', value: formatCurrency(data.summary.gross_revenue) },
        { label: 'Diskon', value: formatCurrency(data.summary.discounts) },
        { label: 'Pajak bersih', value: formatCurrency(data.summary.net_tax) },
        { label: 'Refund', value: formatCurrency(data.summary.refunds) },
        { label: 'Estimasi laba kotor', value: formatCurrency(data.summary.estimated_gross_profit) },
        { label: 'Transaksi', value: money.format(data.summary.transaction_count) },
        { label: 'Barang terjual', value: money.format(data.summary.items_sold) },
    ];

    return (
        <AppLayout>
            <Head title="Laporan" />
            <section className="space-y-6">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-medium text-emerald-700">Analisis toko</p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Laporan penjualan</h1>
                        <p className="mt-1 text-sm text-slate-600">
                            {formatDate(filters.fromDate)} – {formatDate(filters.toDate)}
                        </p>
                    </div>
                    <a
                        className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        href={exportUrl}
                    >
                        Unduh CSV
                    </a>
                </header>

                <form
                    className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-end"
                    onSubmit={applyFilters}
                >
                    <label className="flex-1 text-sm font-medium text-slate-700">
                        Periode
                        <select
                            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
                            onChange={(event) => setPeriod(event.target.value as ReportPeriod)}
                            value={period}
                        >
                            <option value="day">Hari ini</option>
                            <option value="week">7 hari terakhir</option>
                            <option value="month">Bulan ini</option>
                            <option value="custom">Rentang tanggal</option>
                        </select>
                    </label>
                    {period === 'custom' && (
                        <>
                            <label className="flex-1 text-sm font-medium text-slate-700">
                                Dari tanggal
                                <input
                                    className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
                                    onChange={(event) => setFromDate(event.target.value)}
                                    required
                                    type="date"
                                    value={fromDate}
                                />
                            </label>
                            <label className="flex-1 text-sm font-medium text-slate-700">
                                Sampai tanggal
                                <input
                                    className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
                                    onChange={(event) => setToDate(event.target.value)}
                                    required
                                    type="date"
                                    value={toDate}
                                />
                            </label>
                        </>
                    )}
                    <button className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800">
                        Terapkan
                    </button>
                </form>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => (
                        <article
                            className={`rounded-2xl border p-5 shadow-sm ${
                                card.accent
                                    ? 'border-emerald-700 bg-emerald-700 text-white'
                                    : 'border-slate-200 bg-white text-slate-950'
                            }`}
                            key={card.label}
                        >
                            <p className={`text-sm ${card.accent ? 'text-emerald-100' : 'text-slate-500'}`}>
                                {card.label}
                            </p>
                            <p className="mt-2 text-2xl font-bold tracking-tight">{card.value}</p>
                        </article>
                    ))}
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-2 flex items-start justify-between gap-4">
                            <div>
                                <h2 className="font-semibold text-slate-900">Aktivitas harian</h2>
                                <p className="mt-1 text-sm text-slate-500">Penjualan berdasarkan waktu transaksi</p>
                            </div>
                            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                                Stok menipis: {data.summary.low_stock_count}
                            </span>
                        </div>
                        <SalesChart dailyActivity={data.daily_activity} />
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="font-semibold text-slate-900">Metode pembayaran</h2>
                        <div className="mt-4 divide-y divide-slate-100">
                            {data.payment_breakdown.length === 0 ? (
                                <p className="py-6 text-sm text-slate-500">Belum ada transaksi pada periode ini.</p>
                            ) : (
                                data.payment_breakdown.map((payment) => (
                                    <div
                                        className="flex items-center justify-between gap-3 py-3"
                                        key={payment.payment_method}
                                    >
                                        <div>
                                            <p className="text-sm font-medium text-slate-800">
                                                {paymentLabels[payment.payment_method]}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {payment.transaction_count} transaksi
                                            </p>
                                        </div>
                                        <p className="text-sm font-semibold text-slate-900">
                                            {formatCurrency(payment.amount)}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>

                <div className="grid gap-6 xl:grid-cols-2">
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="font-semibold text-slate-900">Produk terlaris</h2>
                        </div>
                        {data.best_sellers.length === 0 ? (
                            <p className="p-5 text-sm text-slate-500">Belum ada produk terjual pada periode ini.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">Produk</th>
                                            <th className="px-5 py-3 font-medium">Terjual</th>
                                            <th className="px-5 py-3 text-right font-medium">Omzet</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {data.best_sellers.map((item) => (
                                            <tr key={`${item.product_name}-${item.sku_snapshot ?? ''}`}>
                                                <td className="px-5 py-3">
                                                    <p className="font-medium text-slate-800">{item.product_name}</p>
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {item.sku_snapshot ?? 'Tanpa SKU'}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-3 text-slate-600">{item.quantity_sold}</td>
                                                <td className="px-5 py-3 text-right font-medium text-slate-800">
                                                    {formatCurrency(item.revenue)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="font-semibold text-slate-900">Rincian harian</h2>
                        </div>
                        <div className="max-h-80 overflow-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-medium">Tanggal</th>
                                        <th className="px-5 py-3 text-right font-medium">Penjualan</th>
                                        <th className="px-5 py-3 text-right font-medium">Refund</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {data.daily_activity.map((day) => (
                                        <tr key={day.date}>
                                            <td className="px-5 py-3 text-slate-700">{formatDate(day.date)}</td>
                                            <td className="px-5 py-3 text-right text-slate-700">
                                                {formatCurrency(day.sales)}
                                            </td>
                                            <td className="px-5 py-3 text-right text-slate-500">
                                                {formatCurrency(day.refunds)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </section>
        </AppLayout>
    );
}
