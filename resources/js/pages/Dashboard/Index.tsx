import { Head } from '@inertiajs/react';

import SalesChart from '../../components/SalesChart';
import AppLayout from '../../layouts/AppLayout';

interface Props {
    data: {
        summary: {
            net_revenue: string;
            transaction_count: number;
            items_sold: number;
            low_stock_count: number;
            estimated_gross_profit: string;
        };
        best_sellers: Array<{
            product_name: string;
            quantity_sold: number;
            revenue: string;
        }>;
        daily_activity: Array<{
            date: string;
            sales: string;
            refunds: string;
            transaction_count: number;
        }>;
    };
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

function formatCurrency(value: string) {
    return `Rp${money.format(Number(value))}`;
}

export default function Dashboard({ data }: Props) {
    const cards = [
        { label: 'Pendapatan bersih hari ini', value: formatCurrency(data.summary.net_revenue), accent: true },
        { label: 'Transaksi hari ini', value: money.format(data.summary.transaction_count) },
        { label: 'Barang terjual hari ini', value: money.format(data.summary.items_sold) },
        { label: 'Estimasi laba kotor', value: formatCurrency(data.summary.estimated_gross_profit) },
    ];

    return (
        <AppLayout>
            <Head title="Dasbor" />
            <section className="space-y-6">
                <header>
                    <p className="text-sm font-medium text-emerald-700">Ringkasan toko</p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Dasbor</h1>
                    <p className="mt-1 text-sm text-slate-600">Performa toko hari ini · zona waktu Asia/Jakarta</p>
                </header>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {cards.map((card) => (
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
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="font-semibold text-slate-900">Aktivitas hari ini</h2>
                                <p className="mt-1 text-sm text-slate-500">Total penjualan per hari</p>
                            </div>
                            <p className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                                Stok menipis: {data.summary.low_stock_count}
                            </p>
                        </div>
                        <SalesChart dailyActivity={data.daily_activity} />
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="font-semibold text-slate-900">Produk terlaris hari ini</h2>
                        {data.best_sellers.length === 0 ? (
                            <p className="py-8 text-sm text-slate-500">Belum ada penjualan hari ini.</p>
                        ) : (
                            <ol className="mt-3 divide-y divide-slate-100">
                                {data.best_sellers.slice(0, 5).map((item, index) => (
                                    <li
                                        className="flex items-center justify-between gap-3 py-3"
                                        key={`${item.product_name}-${index}`}
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-800">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-800">
                                                    {item.product_name}
                                                </p>
                                                <p className="text-xs text-slate-500">{item.quantity_sold} terjual</p>
                                            </div>
                                        </div>
                                        <p className="shrink-0 text-sm font-semibold text-slate-800">
                                            {formatCurrency(item.revenue)}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>
            </section>
        </AppLayout>
    );
}
