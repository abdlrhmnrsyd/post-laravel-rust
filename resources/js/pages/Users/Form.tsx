import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '../../layouts/AppLayout';

interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'cashier';
    is_active: boolean;
}

interface Props {
    user: User | null;
}

export default function UserForm({ user }: Props) {
    const form = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        role: user?.role ?? ('cashier' as const),
        is_active: user?.is_active ?? true,
        password: '',
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (user) form.put(`/users/${user.id}`);
        else form.post('/users');
    }

    return (
        <AppLayout>
            <Head title={user ? 'Kelola pengguna' : 'Pengguna baru'} />
            <section className="mx-auto max-w-3xl space-y-7">
                <header className="border-b border-emerald-950/10 pb-6">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Toko · Akses</p>
                    <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                        {user ? 'Kelola pengguna' : 'Pengguna baru'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">Gunakan alamat email yang dimiliki oleh anggota tim.</p>
                </header>

                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8"
                >
                    <div>
                        <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-800">
                            Nama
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
                    <div>
                        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-800">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                            required
                        />
                        {form.errors.email && (
                            <p role="alert" className="mt-2 text-sm text-rose-700">
                                {form.errors.email}
                            </p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="role" className="mb-2 block text-sm font-semibold text-slate-800">
                            Peran
                        </label>
                        <select
                            id="role"
                            value={form.data.role}
                            onChange={(event) => form.setData('role', event.target.value as 'admin' | 'cashier')}
                            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                        >
                            <option value="cashier">Kasir — transaksi dan riwayat sendiri</option>
                            <option value="admin">Admin — seluruh pengaturan toko</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-800">
                            {user ? 'Password baru' : 'Password'}
                        </label>
                        <input
                            id="password"
                            type="password"
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10"
                            required={!user}
                        />
                        <p className="mt-2 text-xs text-slate-500">
                            {user ? 'Kosongkan jika tidak ingin mengganti password.' : 'Minimal 12 karakter.'}
                        </p>
                        {form.errors.password && (
                            <p role="alert" className="mt-2 text-sm text-rose-700">
                                {form.errors.password}
                            </p>
                        )}
                    </div>
                    {user && (
                        <label className="flex items-start gap-3 rounded-xl bg-[#f4f6f1] p-4 text-sm">
                            <input
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(event) => form.setData('is_active', event.target.checked)}
                                className="mt-0.5 size-4 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                            />
                            <span>
                                <span className="block font-semibold text-slate-900">Akun aktif</span>
                                <span className="mt-1 block text-xs leading-5 text-slate-600">
                                    Nonaktifkan untuk menghentikan akses login tanpa menghapus riwayat.
                                </span>
                            </span>
                        </label>
                    )}
                    <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                        <Link
                            href="/users"
                            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-xl bg-[#173b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan pengguna'}
                        </button>
                    </div>
                </form>
            </section>
        </AppLayout>
    );
}
