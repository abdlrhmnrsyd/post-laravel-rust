import { Link } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';

type UserRole = 'admin' | 'cashier';

interface Props {
    role: UserRole;
    open: boolean;
    onNavigate: () => void;
}

const adminLinks = [
    { href: '/dashboard', label: 'Dasbor' },
    { href: '/pos', label: 'Kasir POS' },
    { href: '/products', label: 'Produk' },
    { href: '/categories', label: 'Kategori' },
    { href: '/inventory', label: 'Stok' },
    { href: '/transactions', label: 'Transaksi' },
    { href: '/reports', label: 'Laporan' },
    { href: '/settings', label: 'Pengaturan' },
    { href: '/users', label: 'Pengguna' },
];

const cashierLinks = [
    { href: '/pos', label: 'Kasir POS' },
    { href: '/transactions', label: 'Transaksi Saya' },
];

export default function Sidebar({ role, open, onNavigate }: Props) {
    const { url } = usePage();
    const links = role === 'admin' ? adminLinks : cashierLinks;

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-950 text-slate-100 transition-transform lg:translate-x-0 ${
                open ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
            <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
                <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-400 font-black text-slate-950">
                    K
                </div>
                <div>
                    <p className="text-lg font-bold tracking-tight">KasirLite</p>
                    <p className="text-xs text-slate-400">Point of Sale</p>
                </div>
            </div>

            <nav aria-label="Navigasi utama" className="flex-1 space-y-1 px-3 py-6">
                {links.map(({ href, label }) => {
                    const active = url === href || url.startsWith(`${href}/`);

                    return (
                        <Link
                            key={href}
                            href={href}
                            onClick={onNavigate}
                            className={`flex items-center rounded-lg px-4 py-3 text-sm font-medium transition ${
                                active
                                    ? 'bg-emerald-400/15 text-emerald-300'
                                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                            }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </nav>

            <div className="border-t border-white/10 px-6 py-4 text-xs text-slate-500">KasirLite POS</div>
        </aside>
    );
}
