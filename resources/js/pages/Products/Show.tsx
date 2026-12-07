import { Head, Link } from '@inertiajs/react';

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
    is_active: boolean;
}

interface Props {
    product: Product;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export default function ProductShow({ product }: Props) {
    return (
        <AppLayout>
            <Head title={product.name} />
            <section className="mx-auto max-w-4xl space-y-7">
                <header className="flex flex-col justify-between gap-5 border-b border-emerald-950/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">
                            Katalog · Detail produk
                        </p>
                        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            {product.name}
                        </h1>
                    </div>
                    <Link
                        href={`/products/${product.id}/edit`}
                        className="rounded-xl bg-[#173b32] px-5 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-900"
                    >
                        Ubah produk
                    </Link>
                </header>

                <div className="grid gap-6 md:grid-cols-[280px_1fr]">
                    <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white">
                        {product.image_path ? (
                            <img
                                src={`/storage/${product.image_path}`}
                                alt={`Foto ${product.name}`}
                                className="aspect-square w-full object-cover"
                            />
                        ) : (
                            <div className="flex aspect-square items-center justify-center bg-[#e7f1e7] font-serif text-8xl text-emerald-900">
                                {product.name.slice(0, 1)}
                            </div>
                        )}
                    </div>
                    <div className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 sm:p-8">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">Status</span>
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${product.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600'}`}
                            >
                                {product.is_active ? 'Aktif' : 'Diarsipkan'}
                            </span>
                        </div>
                        <div className="grid gap-4 border-y border-slate-100 py-5 sm:grid-cols-2">
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">SKU</p>
                                <p className="mt-1 font-semibold text-slate-900">{product.sku || '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">Barcode</p>
                                <p className="mt-1 font-semibold text-slate-900">{product.barcode || '—'}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">Harga modal</p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    Rp {money.format(Number(product.purchase_price))}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">Harga jual</p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    Rp {money.format(Number(product.selling_price))}
                                </p>
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">Persediaan</p>
                                <p className="mt-1 font-serif text-2xl text-[#173b32]">
                                    {product.stock_quantity} {product.unit}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wider text-slate-500">Batas stok menipis</p>
                                <p className="mt-1 font-serif text-2xl text-[#173b32]">
                                    {product.min_stock} {product.unit}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
