import { cn } from "@/components/ui/utils";

const toneClasses = {
  brand: "text-brand-600 bg-brand-50",
  success: "text-emerald-600 bg-emerald-50",
  warning: "text-amber-600 bg-amber-50",
  danger: "text-red-600 bg-red-50",
  info: "text-sky-600 bg-sky-50",
  slate: "text-slate-600 bg-slate-50",
};

/**
 * StatCard - a small KPI tile used on the dashboard.
 */
function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-black/10 transition-transform duration-200 hover:-translate-y-0.5 hover:border-slate-300",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl",
            toneClasses[tone] || toneClasses.slate,
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default StatCard;
