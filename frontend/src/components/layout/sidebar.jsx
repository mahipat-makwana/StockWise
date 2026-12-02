import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/utils";
import {
  LayoutDashboard,
  Package,
  Layers,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Bell,
  LogOut,
  Store,
  UsersRound,
  KeyRound,
  ClipboardList,
  ArrowLeftRight,
  Warehouse,
  ClipboardCheck,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/products", label: "Products", icon: Package },
  { to: "/purchase-orders", label: "Purchase orders", icon: ClipboardList },
  { to: "/transfers", label: "Transfers", icon: ArrowLeftRight, roles: ["owner", "manager"] },
  { to: "/alerts", label: "Alerts & Reorder", icon: Bell },
  { to: "/audit", label: "Audit log", icon: ClipboardCheck, roles: ["owner", "auditor"] },
  { to: "/warehouses", label: "Warehouses", icon: Warehouse, ownerOnly: true },
  { to: "/batches", label: "Batches", icon: Layers },
  { to: "/stock/in", label: "Stock In", icon: ArrowDownCircle, roles: ["owner", "staff", "manager"] },
  { to: "/stock/out", label: "Stock Out", icon: ArrowUpCircle, roles: ["owner", "staff", "manager"] },
  { to: "/stock/history", label: "Movements", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/staff", label: "Staff", icon: UsersRound, ownerOnly: true },
  { to: "/account/password", label: "Change password", icon: KeyRound },
];

function Sidebar({ open = false, onClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-slate-950 transition-transform duration-200 lg:static lg:h-dvh lg:shrink-0 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
      aria-label="Main navigation"
    >
      {/* Brand */}
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg shadow-blue-950/40">
          <Store className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold leading-none tracking-tight text-slate-900">
            StockWise
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">Inventory workspace</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="space-y-1.5">
          {NAV_ITEMS.filter((item) => (!item.ownerOnly || user?.role === "owner") && (!item.roles || item.roles.includes(user?.role))).map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.to ||
              location.pathname.startsWith(item.to + "/");
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-brand-600 text-white shadow-md shadow-blue-950/30"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-200 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-md px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {user?.name || "User"}
            </p>
            <p className="truncate text-xs capitalize text-slate-500">
              {user?.role || "staff"}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-slate-600"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );
}

export default Sidebar;
