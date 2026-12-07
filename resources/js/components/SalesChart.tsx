interface DailyActivity {
    date: string;
    sales: string;
    refunds: string;
    transaction_count: number;
}

interface Props {
    dailyActivity: DailyActivity[];
}

const money = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

function formatCurrency(value: string) {
    return `Rp${money.format(Number(value))}`;
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(`${value}T00:00:00`));
}

export default function SalesChart({ dailyActivity }: Props) {
    const width = 720;
    const height = 220;
    const padding = 28;
    const values = dailyActivity.map((day) => Number(day.sales));
    const maximum = Math.max(...values, 1);
    const step = (width - padding * 2) / Math.max(dailyActivity.length, 1);
    const points = dailyActivity
        .map((day, index) => {
            const x = padding + step * index + step / 2;
            const y = height - padding - (Number(day.sales) / maximum) * (height - padding * 2);
            return `${x},${y}`;
        })
        .join(' ');

    return (
        <div className="overflow-hidden">
            {dailyActivity.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">Belum ada aktivitas pada periode ini.</p>
            ) : (
                <svg
                    aria-label="Grafik penjualan harian"
                    className="h-56 w-full"
                    role="img"
                    viewBox={`0 0 ${width} ${height}`}
                >
                    <line
                        x1={padding}
                        x2={width - padding}
                        y1={height - padding}
                        y2={height - padding}
                        stroke="#e2e8f0"
                    />
                    {dailyActivity.length > 1 && (
                        <polyline fill="none" points={points} stroke="#059669" strokeWidth="3" />
                    )}
                    {dailyActivity.map((day, index) => {
                        const x = padding + step * index + step / 2;
                        const y = height - padding - (Number(day.sales) / maximum) * (height - padding * 2);

                        return (
                            <g key={day.date}>
                                <circle cx={x} cy={y} r="4" fill="#059669">
                                    <title>
                                        {formatDate(day.date)}: {formatCurrency(day.sales)}
                                    </title>
                                </circle>
                            </g>
                        );
                    })}
                    <text fill="#64748b" fontSize="11" x={padding} y={height - 6}>
                        {formatDate(dailyActivity[0].date)}
                    </text>
                    <text fill="#64748b" fontSize="11" textAnchor="end" x={width - padding} y={height - 6}>
                        {formatDate(dailyActivity[dailyActivity.length - 1].date)}
                    </text>
                </svg>
            )}
        </div>
    );
}
