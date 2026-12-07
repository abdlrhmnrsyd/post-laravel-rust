import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

export default function Login() {
    const form = useForm({
        email: '',
        password: '',
        remember: false,
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post('/login', {
            onFinish: () => form.reset('password'),
        });
    }

    return (
        <>
            <Head title="Masuk" />
            <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
                <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
                    <div className="mb-8">
                        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-400 text-lg font-black text-slate-950">
                            K
                        </div>
                        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
                            KasirLite POS
                        </p>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Selamat datang</h1>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            Masuk untuk melanjutkan ke sistem kasir.
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                autoComplete="username"
                                required
                                autoFocus
                                value={form.data.email}
                                onChange={(event) => form.setData('email', event.target.value)}
                                aria-invalid={Boolean(form.errors.email)}
                                aria-describedby={form.errors.email ? 'email-error' : undefined}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                                placeholder="nama@toko.id"
                            />
                            {form.errors.email && (
                                <p id="email-error" role="alert" className="mt-2 text-sm text-red-600">
                                    {form.errors.email}
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                                Kata sandi
                            </label>
                            <input
                                id="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={form.data.password}
                                onChange={(event) => form.setData('password', event.target.value)}
                                aria-invalid={Boolean(form.errors.password)}
                                aria-describedby={form.errors.password ? 'password-error' : undefined}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                            />
                            {form.errors.password && (
                                <p id="password-error" role="alert" className="mt-2 text-sm text-red-600">
                                    {form.errors.password}
                                </p>
                            )}
                        </div>

                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={form.data.remember}
                                onChange={(event) => form.setData('remember', event.target.checked)}
                                className="size-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            Ingat saya
                        </label>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>
                </section>
            </main>
        </>
    );
}
