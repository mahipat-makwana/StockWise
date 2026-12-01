import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

function formatTrendDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function DemandChart({ data, unit }) {
  const width = 760;
  const height = 300;
  const margin = { top: 18, right: 18, bottom: 42, left: 52 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const maxValue = Math.max(1, ...data.map((point) => point.quantity));
  const slotWidth = plotWidth / Math.max(data.length, 1);
  const barWidth = Math.min(34, slotWidth * 0.68);
  const labelStep = Math.max(1, Math.ceil(data.length / 6));
  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue * index) / 4);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 min-w-[600px] w-full"
        role="img"
        aria-label={`Daily stock-out quantities in ${unit} over the selected period`}
      >
        <text x="4" y="14" className="fill-slate-500 text-[11px]">{unit}</text>
        {ticks.map((tick, index) => {
          const y = margin.top + plotHeight - (tick / maxValue) * plotHeight;
          return (
            <g key={index}>
              <line
                x1={margin.left}
                y1={y}
                x2={width - margin.right}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={index === 0 ? undefined : "3 4"}
              />
              <text
                x={margin.left - 9}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px]"
              >
                {Number(tick.toPrecision(3))}
              </text>
            </g>
          );
        })}
        {data.map((point, index) => {
          const barHeight = (point.quantity / maxValue) * plotHeight;
          const x = margin.left + index * slotWidth + (slotWidth - barWidth) / 2;
          const y = margin.top + plotHeight - barHeight;
          const showLabel = index % labelStep === 0 || index === data.length - 1;
          return (
            <g key={point.date}>
              {point.quantity > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, 1)}
                  rx="3"
                  className="fill-brand-600 hover:fill-brand-700"
                >
                  <title>{`${formatTrendDate(point.date)}: ${point.quantity} ${unit}`}</title>
                </rect>
              )}
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={height - 12}
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px]"
                >
                  {formatTrendDate(point.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Reports() {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [days, setDays] = useState(30);

  const { data: products = [], isLoading: isLoadingProducts, error: productsError } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data;
    },
  });

  const productId = selectedProductId || products[0]?._id || "";

  const {
    data: demandTrend,
    isLoading: isLoadingDemand,
    error: demandError,
  } = useQuery({
    queryKey: ["reports", "demand-trend", productId, days],
    enabled: Boolean(productId),
    queryFn: async () => {
      const params = new URLSearchParams({ productId, days: String(days) });
      const res = await api.get(`/reports/demand-trends?${params.toString()}`);
      return res.data.data;
    },
  });

  const { data: summary, isLoading: isLoadingSummary, error: summaryError } = useQuery({
    queryKey: ["reports", "summary"],
    queryFn: async () => {
      const res = await api.get("/reports/stock-summary");
      return res.data.data;
    },
  });

  const { data: expiry, isLoading: isLoadingExpiry, error: expiryError } = useQuery({
    queryKey: ["reports", "expiry"],
    queryFn: async () => {
      const res = await api.get("/reports/expiry");
      return res.data.data;
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500">
          View stock summaries and expiry analytics.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Stock Summary</h2>
            {isLoadingSummary ? (
              <p>Loading...</p>
            ) : summaryError ? (
              <p className="text-sm text-red-600">{getApiErrorMessage(summaryError)}</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="text-slate-500">Total Products</span>
                  <span className="font-medium">{summary?.totalProducts}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="text-slate-500">Total Stock</span>
                  <span className="font-medium">{summary?.totalAvailableStock}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="text-slate-500">Expired Stock</span>
                  <span className="font-medium text-red-600">{summary?.expiredStock}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Expiry Report</h2>
            {isLoadingExpiry ? (
              <p>Loading...</p>
            ) : expiryError ? (
              <p className="text-sm text-red-600">{getApiErrorMessage(expiryError)}</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="text-slate-500">Expired Batches</span>
                  <Badge variant="danger">{expiry?.expiredBatches?.length ?? 0}</Badge>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="text-slate-500">Near Expiry Batches</span>
                  <Badge variant="warning">{expiry?.nearExpiryBatches?.length ?? 0}</Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-5 p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Demand Trends</h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                Based on stock-out movements. This shows issued quantity as a demand signal; it is not sales-order data.
              </p>
            </div>
            <div className="grid w-full grid-cols-1 gap-3 sm:max-w-md sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="demandProduct">Product</Label>
                <select
                  id="demandProduct"
                  value={productId}
                  onChange={(event) => setSelectedProductId(event.target.value)}
                  disabled={isLoadingProducts || products.length === 0}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name} ({product.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="demandDays">Date range</Label>
                <select
                  id="demandDays"
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value))}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </div>
            </div>
          </div>

          {isLoadingProducts ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading products…</p>
          ) : productsError ? (
            <p className="py-10 text-center text-sm text-red-600">{getApiErrorMessage(productsError)}</p>
          ) : products.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Add a product to view its demand trend.</p>
          ) : isLoadingDemand ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading demand trend…</p>
          ) : demandError ? (
            <p className="py-10 text-center text-sm text-red-600">{getApiErrorMessage(demandError)}</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-md bg-slate-50 px-4 py-3 text-sm">
                <p>
                  <span className="text-slate-500">Quantity issued: </span>
                  <span className="font-semibold text-slate-900">
                    {demandTrend.data.reduce((total, point) => total + point.quantity, 0)} {demandTrend.product.unit}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Daily average: </span>
                  <span className="font-semibold text-slate-900">
                    {(demandTrend.data.reduce((total, point) => total + point.quantity, 0) / demandTrend.days).toFixed(2)} {demandTrend.product.unit}
                  </span>
                </p>
              </div>
              {demandTrend.data.some((point) => point.quantity > 0) ? (
                <DemandChart data={demandTrend.data} unit={demandTrend.product.unit} />
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">
                  No stock-out activity is recorded for this product in the selected period.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Reports;
