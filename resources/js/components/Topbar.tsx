import { router } from '@inertiajs/react';

type UserRole = 'admin' | 'cashier';

interface AuthUser {
    name: string;
    email: string;
    role: UserRole;
}

interface Props {
    user: AuthUser | null;
    onMenuClick: () => void;
}

export default function Topbar({ user, onMenuClick }: Props) {
    return (
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    aria-label="Buka menu"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
                    onClick={onMenuClick}
                >
                    <span aria-hidden="true">☰</span>
                </button>
                <div>
                    <p className="text-sm font-semibold text-slate-900">KasirLite</p>
                    <p className="hidden text-xs text-slate-500 sm:block">Sistem kasir dan manajemen toko</p>
                </div>
            </div>

            {user && (
                <div className="flex items-center gap-3 sm:gap-5">
                    <div className="hidden text-right sm:block">
                        <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.role === 'admin' ? 'Administrator' : 'Kasir'}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Keluar
                    </button>
                </div>
            )}
        </header>
    );
}
