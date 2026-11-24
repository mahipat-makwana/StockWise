import { useQuery } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function Reports() {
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
    </div>
  );
}

export default Reports;
