import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState, type FormEvent } from 'react';

import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';

type MovementType = 'sale' | 'stock_in' | 'stock_out' | 'set_count' | 'refund';

interface Product {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    stock_quantity: number;
    min_stock: number;
}

interface Movement {
    id: number;
    product_id: number;
    user_id: number;
    movement_type: MovementType;
    quantity: number;
    previous_stock: number;
    new_stock: number;
    notes: string | null;
    created_at: string;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    products: Paginator<Product>;
    movements: Paginator<Movement>;
    product_names: Record<string, string>;
    user_names: Record<string, string>;
    filters: {
        search: string | null;
        lowStock: boolean | null;
        movementType: MovementType | null;
        productId: number | null;
    };
}

const movementLabels: Record<MovementType, string> = {
    sale: 'Penjualan',
    stock_in: 'Stok masuk',
    stock_out: 'Stok keluar',
    set_count: 'Stok opname',
    refund: 'Retur',
};

function formatDate(value: string) {
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
    }).format(new Date(value));
}

export default function InventoryIndex({ products, movements, product_names, user_names, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [lowStock, setLowStock] = useState(filters.lowStock ?? false);
    const [movementType, setMovementType] = useState(filters.movementType ?? '');

    useEffect(() => {
        setSearch(filters.search ?? '');
        setLowStock(filters.lowStock ?? false);
        setMovementType(filters.movementType ?? '');
    }, [filters.search, filters.lowStock, filters.movementType]);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/inventory',
            {
                search: search.trim(),
                low_stock: lowStock ? 'true' : '',
                movement_type: movementType,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    }

    return (
        <AppLayout>
            <Head title="Persediaan" />
            <section className="space-y-7">
                <header className="flex flex-col justify-between gap-4 border-b border-[#173b32]/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-emerald-800">Operasional · 04</p>
                        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">Persediaan</h1>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            Setiap perubahan stok dicatat bersama alasan, petugas, dan jumlah sebelum/sesudah.
                        </p>
                    </div>
                    <Link
                        href="/inventory/adjustments/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                    >
                        Catat perubahan stok <span aria-hidden="true">+</span>
                    </Link>
                </header>

                <form
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded-2xl border border-[#173b32]/10 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_220px_auto_auto]"
                >
                    <label className="sr-only" htmlFor="inventory-search">Cari produk</label>
                    <input
                        id="inventory-search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Cari nama, SKU, atau barcode"
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                    />
                    <label>
                        <span className="sr-only">Filter pergerakan</span>
                        <select
                            value={movementType}
                            onChange={(event) => setMovementType(event.target.value as MovementType | '')}
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        >
                            <option value="">Semua pergerakan</option>
                            {Object.entries(movementLabels).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="flex items-center gap-2 px-1 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={lowStock}
                            onChange={(event) => setLowStock(event.target.checked)}
                            className="size-4 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                        />
                        Stok menipis
                    </label>
                    <button
                        type="submit"
                        className="rounded-xl border border-emerald-900 px-4 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800"
                    >
                        Terapkan
                    </button>
                </form>

                <div className="grid gap-6 xl:grid-cols-2">
                    <section className="overflow-hidden rounded-2xl border border-[#173b32]/10 bg-white shadow-sm">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="font-serif text-2xl text-[#173b32]">Stok saat ini</h2>
                                <p className="mt-1 text-xs text-slate-500">{products.total} produk aktif</p>
                            </div>
                        </div>
                        {products.data.length === 0 ? (
                            <div className="px-5 py-12 text-center text-sm text-slate-500">Tidak ada produk yang cocok dengan filter.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[540px] text-left text-sm">
                                    <thead className="bg-[#f4f6f1] text-xs uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3 font-semibold">Produk</th>
                                            <th className="px-5 py-3 font-semibold">Tersedia</th>
                                            <th className="px-5 py-3 font-semibold">Batas minimum</th>
                                            <th className="px-5 py-3 text-right font-semibold">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {products.data.map((product) => {
                                            const low = product.stock_quantity <= product.min_stock;
                                            return (
                                                <tr key={product.id}>
                                                    <td className="px-5 py-4">
                                                        <p className="font-semibold text-slate-900">{product.name}</p>
                                                        <p className="mt-1 text-xs text-slate-500">{product.sku || 'Tanpa SKU'}</p>
                                                    </td>
                                                    <td className="px-5 py-4 font-semibold tabular-nums text-[#173b32]">
                                                        {product.stock_quantity} {product.unit}
                                                    </td>
                                                    <td className="px-5 py-4 tabular-nums text-slate-600">
                                                        {product.min_stock} {product.unit}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${low ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
                                                            {low ? 'Menipis' : 'Cukup'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <div className="border-t border-slate-100 px-5 py-4"><Pagination links={products.links} /></div>
                    </section>

                    <section className="overflow-hidden rounded-2xl border border-[#173b32]/10 bg-white shadow-sm">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="font-serif text-2xl text-[#173b32]">Jejak pergerakan</h2>
                            <p className="mt-1 text-xs text-slate-500">Riwayat stok terbaru</p>
                        </div>
                        {movements.data.length === 0 ? (
                            <div className="px-5 py-12 text-center text-sm text-slate-500">Belum ada pergerakan stok.</div>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {movements.data.map((movement) => (
                                    <li key={movement.id} className="px-5 py-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-semibold text-slate-900">
                                                    {product_names[movement.product_id] ?? `Produk #${movement.product_id}`}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {movementLabels[movement.movement_type]} · {user_names[movement.user_id] ?? `Petugas #${movement.user_id}`}
                                                </p>
                                            </div>
                                            <span className="shrink-0 rounded-full bg-[#eef4eb] px-2.5 py-1 text-xs font-semibold text-emerald-950">
                                                {movement.previous_stock} → {movement.new_stock}
                                            </span>
                                        </div>
                                        <div className="mt-2 flex justify-between gap-3 text-xs text-slate-500">
                                            <span>{movement.notes || 'Tanpa catatan'}</span>
                                            <time dateTime={movement.created_at}>{formatDate(movement.created_at)}</time>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="border-t border-slate-100 px-5 py-4"><Pagination links={movements.links} /></div>
                    </section>
                </div>
            </section>
        </AppLayout>
    );
}
