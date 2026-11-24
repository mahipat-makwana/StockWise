import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { getApiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Store } from "lucide-react";

function Register() {
  const [form, setForm] = useState({
    businessName: "",
    businessEmail: "",
    businessPhone: "",
    businessAddress: "",
    ownerName: "",
    ownerEmail: "",
    ownerPassword: "",
  });
  const { register, isRegistering, registerError } = useAuth();

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    register({
      business: {
        name: form.businessName,
        email: form.businessEmail,
        phone: form.businessPhone,
        address: form.businessAddress,
      },
      owner: {
        name: form.ownerName,
        email: form.ownerEmail,
        password: form.ownerPassword,
      },
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-semibold text-slate-900">StockWise</h1>
          <p className="text-sm text-slate-500">Create your business account</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Register a new business</CardTitle>
            <CardDescription>
              A business and an owner account will be created.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-700">Business details</h3>
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business name</Label>
                  <Input
                    id="businessName"
                    placeholder="My Store"
                    value={form.businessName}
                    onChange={(e) => update("businessName", e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessEmail">Business email</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    placeholder="biz@example.com"
                    value={form.businessEmail}
                    onChange={(e) => update("businessEmail", e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="businessPhone">Phone (10 digits)</Label>
                    <Input
                      id="businessPhone"
                      placeholder="9876543210"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      value={form.businessPhone}
                      onChange={(e) => update("businessPhone", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="businessAddress">Address</Label>
                    <Input
                      id="businessAddress"
                      placeholder="City, State"
                      value={form.businessAddress}
                      onChange={(e) => update("businessAddress", e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-700">Owner account</h3>
                <div className="space-y-2">
                  <Label htmlFor="ownerName">Owner name</Label>
                  <Input
                    id="ownerName"
                    placeholder="Jane Doe"
                    value={form.ownerName}
                    onChange={(e) => update("ownerName", e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ownerEmail">Owner email</Label>
                    <Input
                      id="ownerEmail"
                      type="email"
                      placeholder="owner@example.com"
                      value={form.ownerEmail}
                      onChange={(e) => update("ownerEmail", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ownerPassword">Password (min 8 chars)</Label>
                    <Input
                      id="ownerPassword"
                      type="password"
                      placeholder="••••••••"
                      minLength={8}
                      value={form.ownerPassword}
                      onChange={(e) => update("ownerPassword", e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              {registerError && (
                <p className="text-sm text-red-600">
                  {getApiErrorMessage(registerError)}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={isRegistering}>
                {isRegistering ? "Creating..." : "Create account"}
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-brand-600 hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Register;
