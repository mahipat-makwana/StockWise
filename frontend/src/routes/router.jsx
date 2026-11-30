import {
  createHashRouter,
  Outlet,
  Navigate,
} from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext.jsx";
import AuthProvider from "@/contexts/AuthContext.jsx";
import AppShell from "@/components/layout/appShell";

// Auth pages
import Login from "@/pages/auth/Login.jsx";
import Register from "@/pages/auth/Register.jsx";

// Pages
import Dashboard from "@/pages/Dashboard.jsx";
import Products from "@/pages/products/Products.jsx";
import ProductForm from "@/pages/products/ProductForm.jsx";
import Categories from "@/pages/categories/Categories.jsx";
import Suppliers from "@/pages/suppliers/Suppliers.jsx";
import Batches from "@/pages/batches/Batches.jsx";
import StockIn from "@/pages/stock/StockIn.jsx";
import ScanReceive from "@/pages/stock/ScanReceive.jsx";
import StockOut from "@/pages/stock/StockOut.jsx";
import StockAdjustment from "@/pages/stock/StockAdjustment.jsx";
import StockHistory from "@/pages/stock/StockHistory.jsx";
import Alerts from "@/pages/alerts/Alerts.jsx";
import Reports from "@/pages/reports/Reports.jsx";
import Staff from "@/pages/users/Staff.jsx";
import Password from "@/pages/users/Password.jsx";

/**
 * AuthLayout mounts AuthProvider INSIDE the router tree so hooks like
 * useNavigate() work safely inside AuthContext.
 */
function AuthLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

/**
 * Protected route wrapper - redirects to /login when not authenticated.
 */
function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function OwnerRoute() {
  const { user } = useAuth();
  if (user?.role !== "owner") return <Navigate to="/products" replace />;
  return <Outlet />;
}

/**
 * Guest route wrapper - redirects authenticated users to /dashboard.
 */
function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export const router = createHashRouter([
  {
    element: <AuthLayout />,
    children: [
      {
        element: <GuestRoute />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/register", element: <Register /> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/", element: <Navigate to="/dashboard" replace /> },
          { path: "/dashboard", element: <Dashboard /> },
          { path: "/products", element: <Products /> },
          {
            element: <OwnerRoute />,
            children: [
              { path: "/staff", element: <Staff /> },
              { path: "/products/new", element: <ProductForm /> },
              { path: "/products/:id/edit", element: <ProductForm /> },
            ],
          },
          { path: "/categories", element: <Categories /> },
          { path: "/suppliers", element: <Suppliers /> },
          { path: "/batches", element: <Batches /> },
          { path: "/stock/in", element: <StockIn /> },
          { path: "/stock/scan", element: <ScanReceive /> },
          { path: "/stock/out", element: <StockOut /> },
          { path: "/stock/adjustment", element: <StockAdjustment /> },
          { path: "/stock/history", element: <StockHistory /> },
          { path: "/alerts", element: <Alerts /> },
          { path: "/reports", element: <Reports /> },
          { path: "/account/password", element: <Password /> },
        ],
      },
      // Send unknown paths to the dashboard instead of React Router's default 404 screen.
      { path: "*", element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);
