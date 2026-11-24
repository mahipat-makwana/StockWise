import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext.jsx";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";

function Navbar({ onMenu }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:gap-4 sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <Link to="/dashboard" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <span className="text-sm font-bold">SW</span>
          </div>
          <span className="hidden text-base font-semibold text-slate-900 sm:inline">
            StockWise
          </span>
        </Link>
        {user?.businessName && (
          <>
            <span className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div className="min-w-0 flex-1 sm:flex-none">
              <p className="hidden text-[10px] font-medium uppercase tracking-wide text-slate-400 sm:block">
                Business
              </p>
              <p
                className="max-w-full truncate text-xs font-semibold text-slate-800 sm:max-w-[32vw] sm:text-sm"
                title={user.businessName}
                aria-label={`Business: ${user.businessName}`}
              >
                {user.businessName}
              </p>
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-slate-900">
            {user?.name || "User"}
          </p>
          <p className="text-xs capitalize text-slate-500">
            {user?.role || "staff"}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
          {(user?.name || "U").charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
