import { useState, type PropsWithChildren } from 'react';
import { usePage } from '@inertiajs/react';

import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

type UserRole = 'admin' | 'cashier';

interface AuthUser {
    name: string;
    email: string;
    role: UserRole;
}

interface SharedProps extends Record<string, unknown> {
    name: string;
    user: AuthUser | null;
}

export default function AppLayout({ children }: PropsWithChildren) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { props } = usePage<SharedProps>();
    const user = props.user;

    return (
        <div className="min-h-screen bg-slate-100 text-slate-900">
            {mobileMenuOpen && (
                <button
                    aria-label="Tutup menu"
                    className="fixed inset-0 z-20 bg-slate-950/50 lg:hidden"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}
            <Sidebar role={user?.role ?? 'cashier'} open={mobileMenuOpen} onNavigate={() => setMobileMenuOpen(false)} />
            <div className="min-h-screen lg:pl-64">
                <Topbar user={user} onMenuClick={() => setMobileMenuOpen((open) => !open)} />
                <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
        </div>
    );
}
