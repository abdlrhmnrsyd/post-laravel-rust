import { Head, Link } from '@inertiajs/react';

import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';

interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'cashier';
    is_active: boolean;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    users: Paginator<User>;
}

export default function UsersIndex({ users }: Props) {
    return (
        <AppLayout>
            <Head title="Pengguna" />
            <section className="space-y-7">
                <header className="flex flex-col justify-between gap-5 border-b border-emerald-950/10 pb-6 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-800">Toko · Akses</p>
                        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            Pengguna
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            Atur siapa yang dapat mengelola toko dan siapa yang bertugas di meja kasir.
                        </p>
                    </div>
                    <Link
                        href="/users/create"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
                    >
                        <span aria-hidden="true" className="text-lg leading-none">
                            +
                        </span>
                        Tambah pengguna
                    </Link>
                </header>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-950/10 bg-white p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total akun</p>
                        <p className="mt-3 font-serif text-3xl text-[#173b32]">{users.total}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-950/10 bg-[#e7f1e7] p-5 sm:col-span-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                            Keamanan akses
                        </p>
                        <p className="mt-2 text-sm leading-6 text-emerald-950/80">
                            Akun yang dinonaktifkan langsung ditolak saat login. Admin yang sedang masuk tidak dapat
                            menonaktifkan akunnya sendiri.
                        </p>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm">
                    {users.data.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <p className="font-serif text-2xl text-[#173b32]">Belum ada akun tambahan</p>
                            <p className="mt-2 text-sm text-slate-500">
                                Buat akun untuk admin atau kasir yang bertugas.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[680px] text-left text-sm">
                                <thead className="bg-[#f4f6f1] text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold">Nama</th>
                                        <th className="px-5 py-3 font-semibold">Email</th>
                                        <th className="px-5 py-3 font-semibold">Peran</th>
                                        <th className="px-5 py-3 font-semibold">Status</th>
                                        <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {users.data.map((user) => (
                                        <tr key={user.id} className="hover:bg-emerald-50/40">
                                            <td className="px-5 py-4 font-semibold text-slate-900">{user.name}</td>
                                            <td className="px-5 py-4 text-slate-600">{user.email}</td>
                                            <td className="px-5 py-4">
                                                <span className="rounded-full bg-[#e7f1e7] px-2.5 py-1 text-xs font-semibold text-emerald-950">
                                                    {user.role === 'admin' ? 'Admin' : 'Kasir'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-800'}`}
                                                >
                                                    {user.is_active ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <Link
                                                    href={`/users/${user.id}/edit`}
                                                    className="font-semibold text-emerald-800 hover:text-emerald-950"
                                                >
                                                    Kelola akun
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="border-t border-slate-100 px-5 py-4">
                        <Pagination links={users.links} />
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
