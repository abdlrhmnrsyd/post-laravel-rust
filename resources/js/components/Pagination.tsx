import { Link } from '@inertiajs/react';

interface PageLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PageLink[];
}

function labelFor(link: PageLink) {
    return link.label.replace('&laquo;', '‹').replace('&raquo;', '›');
}

export default function Pagination({ links }: PaginationProps) {
    if (links.length < 2) return null;

    return (
        <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center justify-end gap-1">
            {links.map((link, index) =>
                link.url ? (
                    <Link
                        key={`${link.label}-${index}`}
                        href={link.url}
                        aria-current={link.active ? 'page' : undefined}
                        className={`min-w-9 rounded-lg px-3 py-2 text-center text-sm font-medium transition ${
                            link.active
                                ? 'bg-[#173b32] text-white'
                                : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
                        }`}
                    >
                        {labelFor(link)}
                    </Link>
                ) : (
                    <span
                        key={`${link.label}-${index}`}
                        className="min-w-9 px-3 py-2 text-center text-sm text-slate-300"
                    >
                        {labelFor(link)}
                    </span>
                ),
            )}
        </nav>
    );
}
