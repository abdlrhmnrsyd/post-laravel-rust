interface Product {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    selling_price: string | number;
    stock_quantity: number;
}

export interface CartLine {
    product: Product;
    quantity: number;
}

interface Props {
    lines: CartLine[];
    onQuantityChange: (productId: number, quantity: number) => void;
    onRemove: (productId: number) => void;
    onClear: () => void;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export default function Cart({ lines, onQuantityChange, onRemove, onClear }: Props) {
    return (
        <section
            aria-labelledby="cart-heading"
            className="overflow-hidden rounded-[1.4rem] border border-[#173b32]/10 bg-white shadow-sm"
        >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-emerald-800">
                        Ringkasan belanja
                    </p>
                    <h2 id="cart-heading" className="mt-1 font-serif text-2xl text-[#173b32]">
                        Keranjang
                        <span className="ml-2 align-middle font-sans text-sm font-semibold text-slate-400">
                            {lines.reduce((count, line) => count + line.quantity, 0)}
                        </span>
                    </h2>
                </div>
                {lines.length > 0 && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700"
                    >
                        Kosongkan
                    </button>
                )}
            </div>

            {lines.length === 0 ? (
                <div className="px-6 py-10 text-center">
                    <div
                        aria-hidden="true"
                        className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#eef4eb] text-xl text-emerald-900"
                    >
                        +
                    </div>
                    <p className="mt-3 font-semibold text-[#173b32]">Keranjang masih kosong</p>
                    <p className="mt-1 text-sm text-slate-500">Pilih produk untuk mulai transaksi.</p>
                </div>
            ) : (
                <ul className="max-h-[34vh] divide-y divide-slate-100 overflow-y-auto px-5">
                    {lines.map(({ product, quantity }) => (
                        <li key={product.id} className="flex items-center gap-3 py-4">
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                                <div
                                    aria-hidden="true"
                                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eef4eb] font-serif text-lg text-emerald-900"
                                >
                                    {product.name.slice(0, 1)}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-900">{product.name}</p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Rp {money.format(Number(product.selling_price))} / {product.unit}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => onRemove(product.id)}
                                        className="mt-1 text-xs font-medium text-rose-700 hover:underline"
                                    >
                                        Hapus
                                    </button>
                                </div>
                            </div>

                            <div className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        aria-label={`Kurangi ${product.name}`}
                                        onClick={() => onQuantityChange(product.id, quantity - 1)}
                                        className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-800"
                                    >
                                        −
                                    </button>
                                    <span className="min-w-6 text-center text-sm font-semibold tabular-nums">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Tambah ${product.name}`}
                                        disabled={quantity >= product.stock_quantity}
                                        onClick={() => onQuantityChange(product.id, quantity + 1)}
                                        className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        +
                                    </button>
                                </div>
                                <p className="mt-2 text-sm font-bold tabular-nums text-[#173b32]">
                                    Rp {money.format(Number(product.selling_price) * quantity)}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
