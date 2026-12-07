import { useEffect, useState, type FormEvent } from 'react';

interface Category {
    id: number;
    name: string;
}

interface Props {
    categories: Category[];
    search: string;
    categoryId: number | null;
    onSearch: (search: string, categoryId: number | null) => void;
}

export default function ProductSearch({ categories, search: initialSearch, categoryId, onSearch }: Props) {
    const [search, setSearch] = useState(initialSearch);
    const [selectedCategory, setSelectedCategory] = useState(categoryId?.toString() ?? '');

    useEffect(() => {
        setSearch(initialSearch);
        setSelectedCategory(categoryId?.toString() ?? '');
    }, [initialSearch, categoryId]);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onSearch(search.trim(), selectedCategory ? Number(selectedCategory) : null);
    }

    return (
        <form
            onSubmit={submit}
            className="grid gap-3 rounded-2xl border border-[#173b32]/10 bg-white p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_220px_auto]"
        >
            <label className="relative block">
                <span className="sr-only">Cari nama, SKU, atau barcode</span>
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#537065]"
                >
                    ⌕
                </span>
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Nama produk, SKU, barcode…"
                    className="w-full rounded-xl border border-slate-200 bg-[#fbfcfa] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                />
            </label>
            <label>
                <span className="sr-only">Filter kategori</span>
                <select
                    value={selectedCategory}
                    onChange={(event) => setSelectedCategory(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#fbfcfa] px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                >
                    <option value="">Semua kategori</option>
                    {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>
            </label>
            <button
                type="submit"
                className="rounded-xl bg-[#173b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
                Cari produk
            </button>
        </form>
    );
}
