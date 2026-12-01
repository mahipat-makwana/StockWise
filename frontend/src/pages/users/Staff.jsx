import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { UserPlus, UsersRound } from "lucide-react";

function Staff() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "staff", warehouseId: "" });
  const [confirmingStaffId, setConfirmingStaffId] = useState(null);
  const [reactivatingStaffId, setReactivatingStaffId] = useState(null);
  const [staffFilter, setStaffFilter] = useState("active");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [confirmTemporaryPassword, setConfirmTemporaryPassword] = useState("");
  const [reactivationError, setReactivationError] = useState("");

  const { data: staff = [], isLoading, error } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const response = await api.get("/users/staff");
      return response.data.data;
    },
  });
  const { data: warehouses = [] } = useQuery({ queryKey: ["warehouses"], queryFn: async () => (await api.get("/warehouses")).data.data });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post("/users/staff", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      setForm({ name: "", email: "", password: "", role: "staff", warehouseId: "" });
      toast.success("Staff account created");
    },
    onError: (requestError) => toast.error(getApiErrorMessage(requestError)),
  });

  const removeMutation = useMutation({
    mutationFn: (staffId) => api.delete(`/users/staff/${staffId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      setConfirmingStaffId(null);
      toast.success("Staff access removed");
    },
    onError: (requestError) => toast.error(getApiErrorMessage(requestError)),
  });

  const reactivateMutation = useMutation({
    mutationFn: ({ staffId, password }) =>
      api.patch(`/users/staff/${staffId}/reactivate`, { temporaryPassword: password }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      setReactivatingStaffId(null);
      setTemporaryPassword("");
      setConfirmTemporaryPassword("");
      setReactivationError("");
      toast.success("Staff access restored with a new temporary password");
    },
    onError: (requestError) => toast.error(getApiErrorMessage(requestError)),
  });

  const filteredStaff = staff.filter((member) =>
    staffFilter === "all" ||
    (staffFilter === "active" && member.isActive !== false) ||
    (staffFilter === "inactive" && member.isActive === false),
  );

  function submit(event) {
    event.preventDefault();
    createMutation.mutate(form);
  }

  function submitReactivation(event, staffId) {
    event.preventDefault();
    setReactivationError("");
    if (temporaryPassword !== confirmTemporaryPassword) {
      setReactivationError("The temporary passwords do not match.");
      return;
    }
    reactivateMutation.mutate({ staffId, password: temporaryPassword });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Staff</h1>
        <p className="text-sm text-slate-500">Create and manage staff access for this business.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5" /> Add staff member
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="staffName">Name</Label>
              <Input id="staffName" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} autoComplete="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staffEmail">Email</Label>
              <Input id="staffEmail" type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staffPassword">Initial password</Label>
              <Input id="staffPassword" type="password" minLength={8} value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} autoComplete="new-password" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="staffRole">Role</Label>
              <select id="staffRole" className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm" value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value, warehouseId: ["staff", "manager"].includes(event.target.value) ? prev.warehouseId : "" }))}>
                <option value="staff">Staff</option><option value="manager">Manager</option><option value="auditor">Auditor</option>
              </select>
            </div>
            {["staff", "manager"].includes(form.role) && <div className="space-y-2">
              <Label htmlFor="staffWarehouse">Assigned warehouse</Label>
              <select id="staffWarehouse" required className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" value={form.warehouseId} onChange={(event) => setForm((prev) => ({ ...prev, warehouseId: event.target.value }))}>
                <option value="">Select one warehouse</option>{warehouses.map((warehouse) => <option key={warehouse._id} value={warehouse._id}>{warehouse.name} ({warehouse.code})</option>)}
              </select>
            </div>}
            <div className="sm:col-span-3">
              <Button type="submit" disabled={createMutation.isPending}>
                <UserPlus className="h-4 w-4" />
                {createMutation.isPending ? "Creating…" : "Create staff account"}
              </Button>
              <p className="mt-2 text-xs text-slate-500">Share the initial password with the staff member privately.</p>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <UsersRound className="h-5 w-5" /> Team members
            </CardTitle>
            <Label className="flex items-center gap-2 text-sm font-normal text-slate-600">
              Status
              <select
                aria-label="Filter staff by status"
                value={staffFilter}
                onChange={(event) => setStaffFilter(event.target.value)}
                className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="all">All staff</option>
              </select>
            </Label>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
            </div>
          ) : error ? (
            <p className="py-4 text-sm text-red-600">{getApiErrorMessage(error)}</p>
          ) : filteredStaff.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              {staffFilter === "active"
                ? "No active staff accounts."
                : staffFilter === "inactive"
                  ? "No inactive staff accounts."
                  : "No staff accounts yet."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredStaff.map((member) => {
                const staffId = member.userId || member._id;
                const confirming = confirmingStaffId === staffId;
                const reactivating = reactivatingStaffId === staffId;
                const isActive = member.isActive !== false;

                return (
                  <li key={staffId} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{member.name}</p>
                      <p className="text-sm text-slate-500">{member.email}{member.warehouseId?.name ? ` · ${member.warehouseId.name}` : ""}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">{member.role}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${isActive ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                        {isActive ? "Active" : "Inactive"}
                      </span>
                      {isActive && !confirming ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={removeMutation.isPending || reactivateMutation.isPending}
                          aria-label={`Deactivate ${member.name}`}
                          onClick={() => setConfirmingStaffId(staffId)}
                        >
                          Deactivate
                        </Button>
                      ) : !isActive && !reactivating ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={removeMutation.isPending || reactivateMutation.isPending}
                          aria-label={`Reactivate ${member.name}`}
                          onClick={() => {
                            setReactivationError("");
                            setTemporaryPassword("");
                            setConfirmTemporaryPassword("");
                            setReactivatingStaffId(staffId);
                          }}
                        >
                          Reactivate
                        </Button>
                      ) : null}
                    </div>
                    {confirming && (
                      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirm removal of ${member.name}`}>
                        <span className="text-sm text-slate-600">Deactivate this staff member?</span>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={removeMutation.isPending}
                          onClick={() => removeMutation.mutate(staffId)}
                        >
                          {removeMutation.isPending ? "Deactivating…" : "Confirm deactivation"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={removeMutation.isPending}
                          onClick={() => setConfirmingStaffId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                    {reactivating && (
                      <form
                        onSubmit={(event) => submitReactivation(event, staffId)}
                        className="grid w-full grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
                      >
                        <p className="text-sm text-slate-600 sm:col-span-2">
                          Set a new temporary password. Their previous password and sessions stay revoked.
                        </p>
                        <div className="space-y-2">
                          <Label htmlFor={`temporaryPassword-${staffId}`}>Temporary password</Label>
                          <Input
                            id={`temporaryPassword-${staffId}`}
                            type="password"
                            minLength={8}
                            maxLength={72}
                            autoComplete="new-password"
                            value={temporaryPassword}
                            onChange={(event) => setTemporaryPassword(event.target.value)}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`confirmTemporaryPassword-${staffId}`}>Confirm temporary password</Label>
                          <Input
                            id={`confirmTemporaryPassword-${staffId}`}
                            type="password"
                            minLength={8}
                            maxLength={72}
                            autoComplete="new-password"
                            value={confirmTemporaryPassword}
                            onChange={(event) => setConfirmTemporaryPassword(event.target.value)}
                            required
                          />
                        </div>
                        {reactivationError && <p className="text-sm text-red-600 sm:col-span-2">{reactivationError}</p>}
                        <div className="flex gap-2 sm:col-span-2">
                          <Button type="submit" disabled={reactivateMutation.isPending}>
                            {reactivateMutation.isPending ? "Reactivating…" : "Confirm reactivation"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={reactivateMutation.isPending}
                            onClick={() => setReactivatingStaffId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Inactive accounts cannot sign in. Their past inventory activity stays available for audit history. Reactivation requires a new temporary password.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default Staff;
