import { cn } from "./utils";

const buttonVariants = {
  base: "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  variants: {
    variant: {
      default: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
      destructive:
        "bg-red-500 text-white shadow-sm hover:bg-red-600",
      outline:
        "border border-slate-200 bg-white shadow-sm hover:bg-slate-100",
      secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
      ghost: "hover:bg-slate-100",
      link: "text-brand-600 underline-offset-4 hover:underline",
    },
    size: {
      default: "h-9 px-4 py-2",
      sm: "h-8 rounded-md px-3 text-xs",
      lg: "h-11 rounded-md px-8",
      icon: "h-9 w-9",
    },
  },
};

function buttonClassName({ variant = "default", size = "default", className }) {
  return cn(
    buttonVariants.base,
    buttonVariants.variants.variant[variant],
    buttonVariants.variants.size[size],
    className,
  );
}

function Button({
  variant = "default",
  size = "default",
  className,
  children,
  ...props
}) {
  return (
    <button className={buttonClassName({ variant, size, className })} {...props}>
      {children}
    </button>
  );
}

export { Button, buttonClassName };
