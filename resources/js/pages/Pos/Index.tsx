import { Head, router, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

import Cart, { type CartLine } from '../../components/Cart';
import Pagination from '../../components/Pagination';
import PaymentForm, { type PaymentMethod } from '../../components/PaymentForm';
import ProductSearch from '../../components/ProductSearch';
import AppLayout from '../../layouts/AppLayout';

interface Product {
    id: number;
    name: string;
    sku: string | null;
    barcode: string | null;
    unit: string;
    selling_price: string | number;
    stock_quantity: number;
    image_path: string | null;
}

interface Category {
    id: number;
    name: string;
}

interface Paginator<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
}

interface Props {
    products: Paginator<Product>;
    categories: Category[];
    filters: {
        search: string | null;
        categoryId: number | null;
    };
    tax_percentage: string | number;
    checkout_url: string;
}

interface CheckoutData {
    lines: { product_id: number; quantity: number }[];
    discount: string;
    payment_method: PaymentMethod;
    cash_received: string | null;
    idempotency_key: string;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export default function PosIndex({ products, categories, filters, tax_percentage, checkout_url }: Props) {
    const [cart, setCart] = useState<CartLine[]>([]);
    const idempotencyKey = useRef<string | null>(null);
    const form = useForm<CheckoutData>({
        lines: [],
        discount: '0',
        payment_method: 'cash',
        cash_received: '',
        idempotency_key: '',
    });

    const subtotal = cart.reduce((sum, line) => sum + Number(line.product.selling_price) * line.quantity, 0);

    function addProduct(product: Product) {
        if (product.stock_quantity < 1) return;

        setCart((current) => {
            const existing = current.find((line) => line.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock_quantity) return current;
                return current.map((line) =>
                    line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
                );
            }
            return [...current, { product, quantity: 1 }];
        });
    }

    function changeQuantity(productId: number, quantity: number) {
        if (quantity < 1) {
            setCart((current) => current.filter((line) => line.product.id !== productId));
            return;
        }

        setCart((current) =>
            current.map((line) =>
                line.product.id === productId
                    ? { ...line, quantity: Math.min(quantity, line.product.stock_quantity) }
                    : line,
            ),
        );
    }

    function search(search: string, categoryId: number | null) {
        router.get(
            '/pos',
            { search, category_id: categoryId ?? '' },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    }

    function submitCheckout() {
        if (cart.length === 0) return;
        idempotencyKey.current ??= crypto.randomUUID();

        form.transform((data) => ({
            ...data,
            lines: cart.map(({ product, quantity }) => ({ product_id: product.id, quantity })),
            cash_received: data.payment_method === 'cash' ? data.cash_received : null,
            idempotency_key: idempotencyKey.current ?? '',
        }));
        form.post(checkout_url);
    }

    return (
        <AppLayout>
            <Head title="Kasir POS" />
            <section className="space-y-6">
                <header className="flex flex-col justify-between gap-4 border-b border-[#173b32]/10 pb-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-emerald-800">
                            Meja kasir · Penjualan baru
                        </p>
                        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#173b32]">
                            Kasir POS
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            Pindai kode atau cari produk. Harga dan stok dikonfirmasi saat pembayaran.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-full border border-emerald-900/10 bg-[#eef4eb] px-3 py-2 text-xs font-semibold text-emerald-950">
                        <span className="size-2 rounded-full bg-emerald-600" />
                        Transaksi tersimpan aman
                    </div>
                </header>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.8fr)]">
                    <section aria-labelledby="catalog-heading" className="space-y-4">
                        <div className="flex items-baseline justify-between">
                            <h2 id="catalog-heading" className="font-serif text-2xl text-[#173b32]">
                                Pilih produk
                            </h2>
                            <span className="text-xs tabular-nums text-slate-500">{products.total} produk aktif</span>
                        </div>
                        <ProductSearch
                            categories={categories}
                            search={filters.search ?? ''}
                            categoryId={filters.categoryId}
                            onSearch={search}
                        />

                        {products.data.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                                <p className="font-serif text-2xl text-[#173b32]">Produk tidak ditemukan</p>
                                <p className="mt-2 text-sm text-slate-500">Coba kata kunci atau kategori lain.</p>
                            </div>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                                {products.data.map((product) => {
                                    const selected = cart.find((line) => line.product.id === product.id)?.quantity ?? 0;
                                    const unavailable =
                                        product.stock_quantity < 1 || selected >= product.stock_quantity;

                                    return (
                                        <button
                                            key={product.id}
                                            type="button"
                                            disabled={unavailable}
                                            onClick={() => addProduct(product)}
                                            className="group flex min-h-32 gap-3 rounded-2xl border border-[#173b32]/10 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-800/35 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-sm"
                                        >
                                            {product.image_path ? (
                                                <img
                                                    src={`/storage/${product.image_path}`}
                                                    alt=""
                                                    className="size-20 shrink-0 rounded-xl bg-[#eef4eb] object-cover"
                                                />
                                            ) : (
                                                <span
                                                    aria-hidden="true"
                                                    className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#eef4eb] font-serif text-3xl text-emerald-900"
                                                >
                                                    {product.name.slice(0, 1)}
                                                </span>
                                            )}
                                            <span className="flex min-w-0 flex-1 flex-col justify-between py-1">
                                                <span>
                                                    <span className="line-clamp-2 block text-sm font-semibold leading-5 text-slate-900">
                                                        {product.name}
                                                    </span>
                                                    <span className="mt-1 block truncate text-xs text-slate-500">
                                                        {product.sku || product.barcode || 'Tanpa kode'}
                                                    </span>
                                                </span>
                                                <span className="mt-2 flex items-end justify-between gap-2">
                                                    <span className="font-bold tabular-nums text-[#173b32]">
                                                        Rp {money.format(Number(product.selling_price))}
                                                    </span>
                                                    <span className="text-[0.68rem] font-medium text-slate-500">
                                                        Stok {product.stock_quantity} {product.unit}
                                                    </span>
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        <div className="rounded-xl border border-[#173b32]/10 bg-white px-4 py-3">
                            <Pagination links={products.links} />
                        </div>
                    </section>

                    <div className="space-y-4 xl:sticky xl:top-24">
                        <Cart
                            lines={cart}
                            onQuantityChange={changeQuantity}
                            onRemove={(productId) =>
                                setCart((current) => current.filter((line) => line.product.id !== productId))
                            }
                            onClear={() => setCart([])}
                        />
                        <PaymentForm
                            discount={form.data.discount}
                            paymentMethod={form.data.payment_method}
                            cashReceived={form.data.cash_received}
                            subtotal={subtotal}
                            hasItems={cart.length > 0}
                            taxPercentage={tax_percentage}
                            processing={form.processing}
                            errors={form.errors}
                            onDiscountChange={(value) => form.setData('discount', value)}
                            onPaymentMethodChange={(value) => form.setData('payment_method', value)}
                            onCashReceivedChange={(value) => form.setData('cash_received', value)}
                            onSubmit={submitCheckout}
                        />
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
