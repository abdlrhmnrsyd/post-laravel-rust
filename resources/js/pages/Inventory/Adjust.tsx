import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '../../layouts/AppLayout';

interface Product {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    stock_quantity: number;
}

interface Props {
    products: Product[];
}

type AdjustmentType = 'stock_in' | 'stock_out' | 'set_count';

const descriptions: Record<AdjustmentType, string> = {
    stock_in: 'Jumlah yang diterima akan ditambahkan ke stok saat ini.',
    stock_out: 'Jumlah yang dikeluarkan akan dikurangi; stok tidak boleh menjadi negatif.',
    set_count: 'Masukkan hasil hitung fisik sebagai jumlah stok baru.',
};

export default function InventoryAdjust({ products }: Props) {
    const form = useForm({
        product_id: '',
        movement_type: 'stock_in' as AdjustmentType,
        quantity: '',
        notes: '',
    });

    const selectedProduct = products.find((product) => product.id.toString() === form.data.product_id);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/inventory/adjustments');
    }

    return (
        <AppLayout>
            <Head title="Catat perubahan stok" />
            <section className="mx-auto max-w-3xl space-y-6">
                <header className="border-b border-[#173b32]/10 pb-5">
                    <Link href="/inventory" className="text-sm font-semibold text-emerald-800 hover:text-emerald-950">
                        ← Kembali ke persediaan
                    </Link>
                    <p className="mt-5 text-[0.68rem] font-bold uppercase tracking-[0.2em] text-emerald-800">Jejak audit · Persediaan</p>
                    <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">Catat perubahan stok</h1>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                        Perubahan akan tersimpan bersama nama petugas dan alasan agar stok bisa ditelusuri kembali.
                    </p>
                </header>

                <form onSubmit={submit} className="space-y-6 rounded-2xl border border-[#173b32]/10 bg-white p-5 shadow-sm sm:p-8">
                    <label className="block text-sm font-semibold text-slate-800">
                        Produk
                        <select
                            required
                            value={form.data.product_id}
                            onChange={(event) => form.setData('product_id', event.target.value)}
                            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        >
                            <option value="">Pilih produk</option>
                            {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.name} · stok {product.stock_quantity} {product.unit}{product.sku ? ` · ${product.sku}` : ''}
                                </option>
                            ))}
                        </select>
                        {form.errors.product_id && <span className="mt-1 block text-xs text-rose-700">{form.errors.product_id}</span>}
                    </label>

                    <fieldset>
                        <legend className="text-sm font-semibold text-slate-800">Jenis perubahan</legend>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            {([
                                ['stock_in', 'Stok masuk'],
                                ['stock_out', 'Stok keluar'],
                                ['set_count', 'Stok opname'],
                            ] as const).map(([value, label]) => (
                                <label
                                    key={value}
                                    className={`cursor-pointer rounded-xl border p-4 transition ${form.data.movement_type === value ? 'border-emerald-800 bg-[#eef4eb]' : 'border-slate-200 hover:border-emerald-800/40'}`}
                                >
                                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                        <input
                                            type="radio"
                                            name="movement_type"
                                            value={value}
                                            checked={form.data.movement_type === value}
                                            onChange={() => form.setData('movement_type', value)}
                                            className="size-4 text-emerald-800 focus:ring-emerald-700"
                                        />
                                        {label}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <p className="mt-3 rounded-xl bg-[#f4f6f1] px-4 py-3 text-sm leading-6 text-slate-600">
                            {descriptions[form.data.movement_type]}
                            {selectedProduct && (
                                <span className="ml-1 font-semibold text-[#173b32]">
                                    Saat ini {selectedProduct.stock_quantity} {selectedProduct.unit}.
                                </span>
                            )}
                        </p>
                    </fieldset>

                    <label className="block text-sm font-semibold text-slate-800">
                        {form.data.movement_type === 'set_count' ? 'Jumlah stok setelah dihitung' : 'Jumlah unit'}
                        <input
                            type="number"
                            min="1"
                            max="2147483647"
                            step="1"
                            required
                            value={form.data.quantity}
                            onChange={(event) => form.setData('quantity', event.target.value)}
                            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal tabular-nums outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        />
                        {form.errors.quantity && <span className="mt-1 block text-xs text-rose-700">{form.errors.quantity}</span>}
                    </label>

                    <label className="block text-sm font-semibold text-slate-800">
                        Alasan perubahan
                        <textarea
                            rows={3}
                            required
                            maxLength={500}
                            value={form.data.notes}
                            onChange={(event) => form.setData('notes', event.target.value)}
                            placeholder="Contoh: stok awal, barang rusak, atau hasil hitung fisik"
                            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                        />
                        {form.errors.notes && <span className="mt-1 block text-xs text-rose-700">{form.errors.notes}</span>}
                    </label>

                    {products.length === 0 && (
                        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                            Belum ada produk aktif. Tambahkan produk terlebih dahulu sebelum mencatat stok.
                        </p>
                    )}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                        <Link href="/inventory" className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing || products.length === 0}
                            className="rounded-xl bg-[#173b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:opacity-50"
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan pergerakan stok'}
                        </button>
                    </div>
                </form>
            </section>
        </AppLayout>
    );
}
