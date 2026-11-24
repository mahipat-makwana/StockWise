import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext.jsx";
import api, { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";

function Password() {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [validationError, setValidationError] = useState("");

  const changeMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }) =>
      api.patch("/users/me/password", { currentPassword, newPassword }),
    onSuccess: () => {
      queryClient.clear();
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password changed. Sign in with your new password.");
      logout();
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  function submit(event) {
    event.preventDefault();
    setValidationError("");

    if (form.newPassword !== form.confirmPassword) {
      setValidationError("New password and confirmation do not match.");
      return;
    }

    changeMutation.mutate({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    });
  }

  function update(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Change password</h1>
        <p className="text-sm text-slate-500">Update the password for your StockWise account.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="h-5 w-5" /> Account security
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                value={form.currentPassword}
                onChange={(event) => update("currentPassword", event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={form.newPassword}
                onChange={(event) => update("newPassword", event.target.value)}
                required
              />
              <p className="text-xs text-slate-500">Use at least 8 characters.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={form.confirmPassword}
                onChange={(event) => update("confirmPassword", event.target.value)}
                required
              />
            </div>
            {validationError && <p className="text-sm text-red-600">{validationError}</p>}
            <Button type="submit" disabled={changeMutation.isPending}>
              {changeMutation.isPending ? "Changing password…" : "Change password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default Password;
