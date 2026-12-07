import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';

interface Product {
    id: number;
    name: string;
    sku: string | null;
    barcode: string | null;
    category_id: number | null;
    unit: string;
    purchase_price: string | number;
    selling_price: string | number;
    stock_quantity: number;
    min_stock: number;
    image_path: string | null;
}

interface Category {
    id: number;
    name: string;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    products: Paginator<Product>;
    categories: Category[];
    filters: {
        search: string | null;
        categoryId: number | null;
        lowStock: boolean | null;
    };
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export default function ProductsIndex({ products, categories, filters }: Props) {
    const form = useForm({
        search: filters.search ?? '',
        category_id: filters.categoryId?.toString() ?? '',
        low_stock: filters.lowStock ?? false,
    });

    function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.get('/products', { preserveState: true, replace: true });
    }

    function archive(product: Product) {
        if (window.confirm(`Arsipkan ${product.name}? Produk tidak akan dihapus dari transaksi lama.`)) {
            router.delete(`/products/${product.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title="Produk" />
            <section className="space-y-7">
                <header className="flex flex-col justify-between gap-5 border-b border-emerald-950/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Katalog · 02</p>
                        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">Produk</h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            Harga dan kode barang tersusun rapi; stok tetap diaudit lewat menu Persediaan.
                        </p>
                    </div>
                    <Link
                        href="/products/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                    >
                        <span aria-hidden="true" className="text-lg leading-none">
                            +
                        </span>
                        Tambah produk
                    </Link>
                </header>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-950/10 bg-white p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Produk aktif</p>
                        <p className="mt-3 font-serif text-3xl text-[#173b32]">{products.total}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-950/10 bg-[#e7f1e7] p-5 sm:col-span-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                            Kontrol persediaan
                        </p>
                        <p className="mt-2 text-sm leading-6 text-emerald-950/80">
                            Produk baru dimulai dengan stok nol. Catat stok masuk/keluar melalui Persediaan agar jejak
                            audit tetap lengkap.
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={search}
                    className="grid gap-3 rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_auto_auto] md:items-center"
                >
                    <label className="sr-only" htmlFor="product-search">
                        Cari nama, SKU, atau barcode
                    </label>
                    <input
                        id="product-search"
                        value={form.data.search}
                        onChange={(event) => form.setData('search', event.target.value)}
                        placeholder="Cari nama, SKU, atau barcode"
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                    />
                    <label className="sr-only" htmlFor="category-filter">
                        Filter kategori
                    </label>
                    <select
                        id="category-filter"
                        value={form.data.category_id}
                        onChange={(event) => form.setData('category_id', event.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                    >
                        <option value="">Semua kategori</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                    <label className="flex items-center gap-2 px-1 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            checked={form.data.low_stock}
                            onChange={(event) => form.setData('low_stock', event.target.checked)}
                            className="size-4 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                        />
                        Stok menipis
                    </label>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="rounded-xl border border-emerald-900 px-4 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50 disabled:opacity-60"
                    >
                        Terapkan
                    </button>
                </form>

                <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm">
                    {products.data.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <p className="font-serif text-2xl text-[#173b32]">Produk tidak ditemukan</p>
                            <p className="mt-2 text-sm text-slate-500">
                                Coba ubah kata kunci atau tambahkan produk baru.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-[#f4f6f1] text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Produk</th>
                                        <th className="px-5 py-3 font-semibold">Kode</th>
                                        <th className="px-5 py-3 font-semibold">Harga jual</th>
                                        <th className="px-5 py-3 font-semibold">Stok</th>
                                        <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {products.data.map((product) => {
                                        const low = product.stock_quantity <= product.min_stock;
                                        return (
                                            <tr key={product.id} className="hover:bg-emerald-50/40">
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        {product.image_path ? (
                                                            <img
                                                                src={`/storage/${product.image_path}`}
                                                                alt=""
                                                                className="size-11 rounded-xl object-cover"
                                                            />
                                                        ) : (
                                                            <div
                                                                aria-hidden="true"
                                                                className="flex size-11 items-center justify-center rounded-xl bg-[#e7f1e7] font-serif text-xl text-emerald-900"
                                                            >
                                                                {product.name.slice(0, 1)}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <Link
                                                                href={`/products/${product.id}`}
                                                                className="font-semibold text-slate-900 hover:text-emerald-800"
                                                            >
                                                                {product.name}
                                                            </Link>
                                                            <p className="mt-1 text-xs text-slate-500">
                                                                {product.unit}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-slate-600">
                                                    <p>{product.sku || 'Tanpa SKU'}</p>
                                                    <p className="mt-1 text-xs text-slate-400">
                                                        {product.barcode || 'Tanpa barcode'}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4 font-semibold text-slate-900">
                                                    Rp {money.format(Number(product.selling_price))}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${low ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}
                                                    >
                                                        {product.stock_quantity} {product.unit}
                                                        {low ? ' · Menipis' : ''}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    <div className="inline-flex items-center gap-3">
                                                        <Link
                                                            href={`/products/${product.id}/edit`}
                                                            className="font-semibold text-emerald-800 hover:text-emerald-950"
                                                        >
                                                            Ubah
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => archive(product)}
                                                            className="font-semibold text-rose-700 hover:text-rose-900"
                                                        >
                                                            Arsipkan
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="border-t border-slate-100 px-5 py-4">
                        <Pagination links={products.links} />
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
