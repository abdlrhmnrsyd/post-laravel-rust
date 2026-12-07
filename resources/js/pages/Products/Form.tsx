import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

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

interface Props {
    product: Product | null;
    categories: Category[];
}

export default function ProductForm({ product, categories }: Props) {
    const form = useForm({
        name: product?.name ?? '',
        sku: product?.sku ?? '',
        barcode: product?.barcode ?? '',
        category_id: product?.category_id?.toString() ?? '',
        unit: product?.unit ?? 'pcs',
        purchase_price: product?.purchase_price?.toString() ?? '',
        selling_price: product?.selling_price?.toString() ?? '',
        min_stock: product?.min_stock?.toString() ?? '0',
        image: null as File | null,
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (product) form.put(`/products/${product.id}`);
        else form.post('/products');
    }

    return (
        <AppLayout>
            <Head title={product ? 'Ubah produk' : 'Produk baru'} />
            <section className="mx-auto max-w-5xl space-y-7">
                <header className="border-b border-emerald-950/10 pb-6">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Katalog · Produk</p>
                    <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                        {product ? 'Ubah produk' : 'Produk baru'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                        Lengkapi identitas dan harga barang. Stok awal dicatat terpisah sebagai pergerakan persediaan.
                    </p>
                </header>

                <form
                    onSubmit={submit}
                    encType="multipart/form-data"
                    className="grid gap-6 rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm lg:grid-cols-[1fr_300px] sm:p-8"
                >
                    <div className="space-y-5">
                        <div>
                            <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-800">
                                Nama produk
                            </label>
                            <input
                                id="name"
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                required
                            />
                            {form.errors.name && (
                                <p role="alert" className="mt-2 text-sm text-rose-700">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="sku" className="mb-2 block text-sm font-semibold text-slate-800">
                                    SKU
                                </label>
                                <input
                                    id="sku"
                                    value={form.data.sku}
                                    onChange={(event) => form.setData('sku', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    placeholder="Opsional"
                                />
                                {form.errors.sku && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.sku}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="barcode" className="mb-2 block text-sm font-semibold text-slate-800">
                                    Barcode
                                </label>
                                <input
                                    id="barcode"
                                    value={form.data.barcode}
                                    onChange={(event) => form.setData('barcode', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    placeholder="Opsional"
                                />
                                {form.errors.barcode && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.barcode}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="category_id"
                                    className="mb-2 block text-sm font-semibold text-slate-800"
                                >
                                    Kategori
                                </label>
                                <select
                                    id="category_id"
                                    value={form.data.category_id}
                                    onChange={(event) => form.setData('category_id', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                >
                                    <option value="">Tanpa kategori</option>
                                    {categories.map((category) => (
                                        <option key={category.id} value={category.id}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                                {form.errors.category_id && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.category_id}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="unit" className="mb-2 block text-sm font-semibold text-slate-800">
                                    Satuan
                                </label>
                                <input
                                    id="unit"
                                    value={form.data.unit}
                                    onChange={(event) => form.setData('unit', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    required
                                />
                                {form.errors.unit && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.unit}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-3">
                            <div>
                                <label
                                    htmlFor="purchase_price"
                                    className="mb-2 block text-sm font-semibold text-slate-800"
                                >
                                    Harga modal (Rp)
                                </label>
                                <input
                                    id="purchase_price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.data.purchase_price}
                                    onChange={(event) => form.setData('purchase_price', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    required
                                />
                                {form.errors.purchase_price && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.purchase_price}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="selling_price"
                                    className="mb-2 block text-sm font-semibold text-slate-800"
                                >
                                    Harga jual (Rp)
                                </label>
                                <input
                                    id="selling_price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.data.selling_price}
                                    onChange={(event) => form.setData('selling_price', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    required
                                />
                                {form.errors.selling_price && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.selling_price}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="min_stock" className="mb-2 block text-sm font-semibold text-slate-800">
                                    Batas stok menipis
                                </label>
                                <input
                                    id="min_stock"
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={form.data.min_stock}
                                    onChange={(event) => form.setData('min_stock', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                                    required
                                />
                                {form.errors.min_stock && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.min_stock}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <aside className="space-y-4">
                        <div className="rounded-2xl bg-[#e7f1e7] p-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">Stok awal</p>
                            <p className="mt-2 font-serif text-3xl text-[#173b32]">
                                {product?.stock_quantity ?? 0} {product?.unit ?? form.data.unit}
                            </p>
                            <p className="mt-2 text-xs leading-5 text-emerald-950/75">
                                Perubahan stok dilakukan dari menu Persediaan agar tercatat di riwayat.
                            </p>
                        </div>
                        {!product && (
                            <div>
                                <label htmlFor="image" className="mb-2 block text-sm font-semibold text-slate-800">
                                    Foto produk <span className="font-normal text-slate-500">(opsional)</span>
                                </label>
                                <input
                                    id="image"
                                    type="file"
                                    accept="image/*"
                                    onChange={(event) => form.setData('image', event.target.files?.[0] ?? null)}
                                    className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-900"
                                />
                                <p className="mt-2 text-xs text-slate-500">Gambar maksimal 2 MB.</p>
                                {form.errors.image && (
                                    <p role="alert" className="mt-2 text-sm text-rose-700">
                                        {form.errors.image}
                                    </p>
                                )}
                            </div>
                        )}
                    </aside>

                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row lg:col-span-2">
                        <Link
                            href="/products"
                            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-xl bg-[#173b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan produk'}
                        </button>
                    </div>
                </form>
            </section>
        </AppLayout>
    );
}
