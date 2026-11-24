import { useQuery } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

function isExpired(dateValue) {
  if (!dateValue) return false;
  const expiryDate = new Date(dateValue);
  const today = new Date();
  expiryDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return expiryDate < today;
}

function Batches() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const res = await api.get("/batches");
      return res.data.data;
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Batches</h1>
        <p className="text-sm text-slate-500">
          View inventory batches per product and their expiry status.
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-600">
              {getApiErrorMessage(error)}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Expiry</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data || []).map((b) => (
                  <TableRow key={b._id}>
                    <TableCell className="font-medium">
                      {b.productId?.name || "—"}
                    </TableCell>
                    <TableCell>{b.batchNumber || "—"}</TableCell>
                    <TableCell>
                      {b.receivedAt
                        ? new Date(b.receivedAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                    <TableCell>{b.quantityReceived}</TableCell>
                    <TableCell>{b.remainingQty}</TableCell>
                    <TableCell>
                      {b.expiryDate ? (
                        <Badge
                          variant={
                            isExpired(b.expiryDate) ? "danger" : "default"
                          }
                        >
                          {new Date(b.expiryDate).toLocaleDateString()}
                        </Badge>
                      ) : (
                        <Badge variant="default">No expiry</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {(data || []).length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-slate-500"
                    >
                      No batches found. Add stock via Stock In.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Batches;
