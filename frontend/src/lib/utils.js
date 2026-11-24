import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind classes safely (clsx + tailwind-merge).
 * Usage: cn("px-4 py-2", condition && "bg-red-500", "text-sm")
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as currency (INR-friendly default).
 */
export function formatCurrency(value, currency = "INR") {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  });
}

/**
 * Format a plain number with Indian-style grouping.
 */
export function formatNumber(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a date string into a readable label.
 */
export function formatDate(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Format a date + time.
 */
export function formatDateTime(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Get a human-readable label for a stock movement type.
 */
export function movementTypeLabel(type) {
  switch (type) {
    case "stock_in":
      return "Stock In";
    case "stock_out":
      return "Stock Out";
    case "adjustment":
      return "Adjustment";
    default:
      return type || "Unknown";
  }
}

/**
 * Status pill color classes.
 */
export function statusClasses(status) {
  switch (status) {
    case "active":
      return "bg-red-100 text-red-700 ring-red-200";
    case "resolved":
      return "bg-emerald-100 text-emerald-700 ring-emerald-200";
    case "owner":
      return "bg-brand-100 text-brand-700 ring-brand-200";
    case "staff":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}