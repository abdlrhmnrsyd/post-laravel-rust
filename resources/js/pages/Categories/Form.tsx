import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '../../layouts/AppLayout';

interface Category {
    id: number;
    name: string;
    description: string | null;
}

interface Props {
    category: Category | null;
}

export default function CategoryForm({ category }: Props) {
    const form = useForm({
        name: category?.name ?? '',
        description: category?.description ?? '',
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (category) form.put(`/categories/${category.id}`);
        else form.post('/categories');
    }

    return (
        <AppLayout>
            <Head title={category ? 'Ubah kategori' : 'Kategori baru'} />
            <section className="mx-auto max-w-3xl space-y-7">
                <header className="border-b border-emerald-950/10 pb-6">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Katalog · Kategori</p>
                    <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                        {category ? 'Ubah kategori' : 'Kategori baru'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">Nama yang jelas memudahkan kasir menemukan barang.</p>
                </header>

                <form
                    onSubmit={submit}
                    className="space-y-6 rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8"
                >
                    <div>
                        <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-800">
                            Nama kategori
                        </label>
                        <input
                            id="name"
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            aria-invalid={Boolean(form.errors.name)}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                            placeholder="Contoh: Minuman"
                            required
                        />
                        {form.errors.name && (
                            <p role="alert" className="mt-2 text-sm text-rose-700">
                                {form.errors.name}
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="description" className="mb-2 block text-sm font-semibold text-slate-800">
                            Keterangan <span className="font-normal text-slate-500">(opsional)</span>
                        </label>
                        <textarea
                            id="description"
                            rows={4}
                            value={form.data.description}
                            onChange={(event) => form.setData('description', event.target.value)}
                            aria-invalid={Boolean(form.errors.description)}
                            className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                            placeholder="Deskripsi singkat untuk tim toko"
                        />
                        {form.errors.description && (
                            <p role="alert" className="mt-2 text-sm text-rose-700">
                                {form.errors.description}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                        <Link
                            href="/categories"
                            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-xl bg-[#173b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan kategori'}
                        </button>
                    </div>
                </form>
            </section>
        </AppLayout>
    );
}
