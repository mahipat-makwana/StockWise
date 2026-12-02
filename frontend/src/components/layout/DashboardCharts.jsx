import { formatCurrency } from "@/lib/utils";

const COLORS = [
  "#3478f6",
  "#16a34a",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
];

function compactCurrency(value) {
  const amount = Number(value) || 0;
  if (amount >= 1_000_000) return `₹${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(0)}k`;
  return `₹${Math.round(amount)}`;
}

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-black/10 sm:p-5">
      <div className="mb-3">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          {title}
        </h2>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function EmptyChart({ label }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
      {label}
    </div>
  );
}

function StockByWarehouseChart({ data = [] }) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const visible = sorted.slice(0, 5);
  if (sorted.length > 5) {
    visible.push({
      id: "other",
      name: "Other",
      value: sorted.slice(5).reduce((sum, row) => sum + row.value, 0),
    });
  }
  const maxValue = Math.max(1, ...visible.map((row) => row.value));
  const width = 420;
  const height = 224;
  const margin = { top: 12, right: 12, bottom: 42, left: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const slotWidth = plotWidth / Math.max(visible.length, 1);
  const ticks = Array.from({ length: 4 }, (_, index) => (maxValue * index) / 3);

  if (!visible.length || visible.every((row) => row.value <= 0)) {
    return <EmptyChart label="No available stock value to chart yet." />;
  }

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 min-w-82.5 w-full"
        role="img"
        aria-label="Available stock value by warehouse"
      >
        {ticks.map((tick, index) => {
          const y = margin.top + plotHeight - (tick / maxValue) * plotHeight;
          return (
            <g key={index}>
              <line
                x1={margin.left}
                y1={y}
                x2={width - margin.right}
                y2={y}
                stroke="#26364f"
              />
              <text
                x={margin.left - 7}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {compactCurrency(tick)}
              </text>
            </g>
          );
        })}
        {visible.map((row, index) => {
          const barWidth = Math.min(38, slotWidth * 0.58);
          const barHeight = (row.value / maxValue) * plotHeight;
          const x =
            margin.left + index * slotWidth + (slotWidth - barWidth) / 2;
          const y = margin.top + plotHeight - barHeight;
          const label =
            row.name.length > 11 ? `${row.name.slice(0, 10)}…` : row.name;
          return (
            <g key={row.id}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 1)}
                rx="5"
                fill={COLORS[index % COLORS.length]}
              >
                <title>{`${row.name}: ${formatCurrency(row.value)}`}</title>
              </rect>
              <text
                x={x + barWidth / 2}
                y={height - 12}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function StockByCategoryChart({ data = [] }) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const visible = sorted.slice(0, 5);
  if (sorted.length > 5) {
    visible.push({
      id: "other",
      name: "Other",
      value: sorted.slice(5).reduce((sum, row) => sum + row.value, 0),
    });
  }
  const total = visible.reduce((sum, row) => sum + row.value, 0);

  if (!visible.length || total <= 0) {
    return <EmptyChart label="No categorized stock value to chart yet." />;
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex h-56 items-center gap-2 overflow-x-auto">
      <svg
        viewBox="0 0 170 170"
        className="h-44 min-w-40 shrink-0"
        role="img"
        aria-label="Stock value by product category"
      >
        <circle
          cx="85"
          cy="85"
          r={radius}
          fill="none"
          stroke="#1b2a40"
          strokeWidth="24"
        />
        {visible.map((row, index) => {
          const segment = (row.value / total) * circumference;
          const currentOffset = offset;
          offset += segment;
          return (
            <circle
              key={row.id}
              cx="85"
              cy="85"
              r={radius}
              fill="none"
              stroke={COLORS[index % COLORS.length]}
              strokeWidth="24"
              strokeDasharray={`${segment} ${circumference - segment}`}
              strokeDashoffset={-currentOffset}
              transform="rotate(-90 85 85)"
            >
              <title>{`${row.name}: ${formatCurrency(row.value)}`}</title>
            </circle>
          );
        })}
        <text
          x="85"
          y="81"
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          Stock value
        </text>
        <text
          x="85"
          y="98"
          textAnchor="middle"
          className="fill-slate-200 text-[11px] font-semibold"
        >
          {compactCurrency(total)}
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2">
        {visible.map((row, index) => (
          <li key={row.id} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span
              className="min-w-0 flex-1 truncate text-slate-700"
              title={row.name}
            >
              {row.name}
            </span>
            <span className="shrink-0 tabular-nums text-slate-500">
              {Math.round((row.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PurchaseOrderChart({ data = [] }) {
  const maxValue = Math.max(1, ...data.map((point) => point.value));
  const width = 420;
  const height = 224;
  const margin = { top: 16, right: 14, bottom: 34, left: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const points = data.map((point, index) => ({
    ...point,
    x:
      margin.left +
      (data.length <= 1
        ? plotWidth / 2
        : (index / (data.length - 1)) * plotWidth),
    y: margin.top + plotHeight - (point.value / maxValue) * plotHeight,
  }));
  const ticks = Array.from({ length: 4 }, (_, index) => (maxValue * index) / 3);
  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");

  if (!data.some((point) => point.value > 0)) {
    return (
      <EmptyChart label="No approved purchase orders in the last six months." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 min-w-82.5 w-full"
        role="img"
        aria-label="Approved purchase order value over the last six months"
      >
        {ticks.map((tick, index) => {
          const y = margin.top + plotHeight - (tick / maxValue) * plotHeight;
          return (
            <g key={index}>
              <line
                x1={margin.left}
                y1={y}
                x2={width - margin.right}
                y2={y}
                stroke="#26364f"
                strokeDasharray={index ? "3 4" : undefined}
              />
              <text
                x={margin.left - 7}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {compactCurrency(tick)}
              </text>
            </g>
          );
        })}
        <path
          d={path}
          fill="none"
          stroke="#3478f6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point) => (
          <g key={point.month}>
            <circle
              cx={point.x}
              cy={point.y}
              r="4.5"
              fill="#3478f6"
              stroke="#111c2f"
              strokeWidth="2"
            >
              <title>{`${point.label}: ${formatCurrency(point.value)}`}</title>
            </circle>
            <text
              x={point.x}
              y={height - 11}
              textAnchor="middle"
              className="fill-slate-500 text-[10px]"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function DashboardCharts({ charts, isOwner }) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <ChartCard
        title="Stock value by warehouse"
        subtitle={
          isOwner
            ? "Business-wide available stock at recorded cost"
            : "Available stock at recorded cost for your warehouse"
        }
      >
        <StockByWarehouseChart data={charts?.stockValueByWarehouse} />
      </ChartCard>
      <ChartCard
        title="Stock value by category"
        subtitle={
          isOwner
            ? "Business-wide available inventory by category"
            : "Available inventory by category"
        }
      >
        <StockByCategoryChart data={charts?.stockValueByCategory} />
      </ChartCard>
      <ChartCard
        title="Purchase order value"
        subtitle={
          isOwner
            ? "Approved orders across warehouses, last six months"
            : "Approved orders, last six months"
        }
      >
        <PurchaseOrderChart data={charts?.purchaseOrderValueByMonth} />
      </ChartCard>
    </div>
  );
}

export default DashboardCharts;
