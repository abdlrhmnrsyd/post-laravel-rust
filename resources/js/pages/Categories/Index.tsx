import { Head, Link, router } from '@inertiajs/react';

import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';

interface Category {
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    categories: Paginator<Category>;
}

export default function CategoriesIndex({ categories }: Props) {
    function remove(category: Category) {
        if (window.confirm(`Arsipkan kategori "${category.name}"? Kategori yang dipakai produk tidak dapat dihapus.`)) {
            router.delete(`/categories/${category.id}`);
        }
    }

    return (
        <AppLayout>
            <Head title="Kategori" />
            <section className="space-y-7">
                <header className="flex flex-col justify-between gap-5 border-b border-emerald-950/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Katalog · 01</p>
                        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            Kategori
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            Kelompokkan produk agar pencarian dan transaksi di meja kasir lebih cepat.
                        </p>
                    </div>
                    <Link
                        href="/categories/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                        <span aria-hidden="true" className="text-lg leading-none">
                            +
                        </span>
                        Tambah kategori
                    </Link>
                </header>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-950/10 bg-white p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total kategori</p>
                        <p className="mt-3 font-serif text-3xl text-[#173b32]">{categories.total}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-950/10 bg-[#e7f1e7] p-5 sm:col-span-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                            Catatan katalog
                        </p>
                        <p className="mt-2 text-sm leading-6 text-emerald-950/80">
                            Kategori yang masih digunakan produk dipertahankan untuk menjaga data transaksi tetap utuh.
                        </p>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <h2 className="font-semibold text-slate-900">Daftar kategori</h2>
                        <span className="text-xs text-slate-500">{categories.data.length} ditampilkan</span>
                    </div>
                    {categories.data.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <p className="font-serif text-2xl text-[#173b32]">Katalog masih kosong</p>
                            <p className="mt-2 text-sm text-slate-500">
                                Tambahkan kategori pertama untuk mulai merapikan produk.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[620px] text-left text-sm">
                                <thead className="bg-[#f4f6f1] text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Nama kategori</th>
                                        <th className="px-5 py-3 font-semibold">Keterangan</th>
                                        <th className="px-5 py-3 font-semibold">Status</th>
                                        <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {categories.data.map((category) => (
                                        <tr key={category.id} className="hover:bg-emerald-50/40">
                                            <td className="px-5 py-4 font-semibold text-slate-900">{category.name}</td>
                                            <td className="px-5 py-4 text-slate-600">{category.description || '—'}</td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-500'}`}
                                                >
                                                    {category.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-3">
                                                    <Link
                                                        href={`/categories/${category.id}/edit`}
                                                        className="font-semibold text-emerald-800 hover:text-emerald-950"
                                                    >
                                                        Ubah
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => remove(category)}
                                                        className="font-semibold text-rose-700 hover:text-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="border-t border-slate-100 px-5 py-4">
                        <Pagination links={categories.links} />
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
