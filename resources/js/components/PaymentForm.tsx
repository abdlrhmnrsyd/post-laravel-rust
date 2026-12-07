export type PaymentMethod = 'cash' | 'bank_transfer' | 'qris' | 'other';

interface Props {
    discount: string;
    paymentMethod: PaymentMethod;
    cashReceived: string | null;
    subtotal: number;
    hasItems: boolean;
    taxPercentage: string | number;
    processing: boolean;
    errors: {
        discount?: string;
        cash_received?: string;
        lines?: string;
    };
    onDiscountChange: (value: string) => void;
    onPaymentMethodChange: (value: PaymentMethod) => void;
    onCashReceivedChange: (value: string) => void;
    onSubmit: () => void;
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export default function PaymentForm({
    discount,
    paymentMethod,
    cashReceived,
    subtotal,
    hasItems,
    taxPercentage,
    processing,
    errors,
    onDiscountChange,
    onPaymentMethodChange,
    onCashReceivedChange,
    onSubmit,
}: Props) {
    const discountAmount = Math.max(0, Number(discount) || 0);
    const taxable = Math.max(0, subtotal - discountAmount);
    const tax = Math.round((taxable * Number(taxPercentage)) / 100);
    const total = taxable + tax;
    const cash = Number(cashReceived) || 0;
    const change = Math.max(0, cash - total);

    return (
        <section
            aria-labelledby="payment-heading"
            className="rounded-[1.4rem] border border-[#173b32]/10 bg-[#fbfcfa] p-5"
        >
            <div className="flex items-end justify-between border-b border-dashed border-slate-300 pb-4">
                <div>
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-emerald-800">
                        Selesaikan penjualan
                    </p>
                    <h2 id="payment-heading" className="mt-1 font-serif text-2xl text-[#173b32]">
                        Pembayaran
                    </h2>
                </div>
                <span className="text-xs text-slate-500">Rupiah · IDR</span>
            </div>

            <div className="space-y-3 py-4 text-sm">
                <div className="flex justify-between gap-4 text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-medium tabular-nums">Rp {money.format(subtotal)}</span>
                </div>
                <label className="flex items-center justify-between gap-4 text-slate-600">
                    <span>Diskon transaksi</span>
                    <span className="flex items-center gap-1">
                        <span className="text-xs text-slate-400">Rp</span>
                        <input
                            type="number"
                            min="0"
                            max={subtotal}
                            step="1"
                            value={discount}
                            onChange={(event) => onDiscountChange(event.target.value)}
                            aria-label="Diskon transaksi dalam Rupiah"
                            className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-right text-sm tabular-nums outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/10"
                        />
                    </span>
                </label>
                {errors.discount && <p className="text-xs text-rose-700">{errors.discount}</p>}
                <div className="flex justify-between gap-4 text-slate-600">
                    <span>Estimasi pajak ({Number(taxPercentage)}%)</span>
                    <span className="font-medium tabular-nums">Rp {money.format(tax)}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-dashed border-slate-300 pt-3">
                    <span className="font-semibold text-slate-800">Total dibayar</span>
                    <span className="font-serif text-2xl font-semibold tabular-nums text-[#173b32]">
                        Rp {money.format(total)}
                    </span>
                </div>
            </div>

            <label className="block text-sm font-semibold text-slate-800">
                Metode pembayaran
                <select
                    value={paymentMethod}
                    onChange={(event) => onPaymentMethodChange(event.target.value as PaymentMethod)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-800/10"
                >
                    <option value="cash">Tunai</option>
                    <option value="qris">QRIS</option>
                    <option value="bank_transfer">Transfer bank</option>
                    <option value="other">Lainnya</option>
                </select>
            </label>

            {paymentMethod === 'cash' && (
                <div className="mt-4">
                    <label className="block text-sm font-semibold text-slate-800" htmlFor="cash-received">
                        Uang diterima
                    </label>
                    <div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-emerald-800 focus-within:ring-4 focus-within:ring-emerald-800/10">
                        <span className="text-sm text-slate-400">Rp</span>
                        <input
                            id="cash-received"
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={cashReceived ?? ''}
                            onChange={(event) => onCashReceivedChange(event.target.value)}
                            className="w-full border-0 bg-transparent px-2 py-3 text-right text-sm outline-none"
                        />
                    </div>
                    {errors.cash_received && <p className="mt-1 text-xs text-rose-700">{errors.cash_received}</p>}
                    <div className="mt-2 flex justify-between text-sm text-slate-500">
                        <span>Kembalian</span>
                        <span
                            className={`font-semibold tabular-nums ${cash < total ? 'text-amber-700' : 'text-emerald-800'}`}
                        >
                            Rp {money.format(change)}
                        </span>
                    </div>
                </div>
            )}
            {errors.lines && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{errors.lines}</p>}

            <button
                type="button"
                onClick={onSubmit}
                disabled={processing || !hasItems}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#173b32] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
            >
                {processing ? 'Memproses transaksi…' : 'Bayar & cetak struk'}
                {!processing && <span aria-hidden="true">→</span>}
            </button>
            <p className="mt-3 text-center text-[0.7rem] leading-5 text-slate-500">
                Harga, pajak, dan ketersediaan stok akan dihitung ulang oleh server.
            </p>
        </section>
    );
}
