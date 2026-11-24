import * as RadixTooltip from "@radix-ui/react-tooltip";
import { cn } from "./utils";

function TooltipProvider({ children, ...props }) {
  return <RadixTooltip.Provider {...props}>{children}</RadixTooltip.Provider>;
}

function Tooltip({ children, ...props }) {
  return <RadixTooltip.Root {...props}>{children}</RadixTooltip.Root>;
}

function TooltipTrigger({ children, asChild = true, ...props }) {
  return (
    <RadixTooltip.Trigger asChild={asChild} {...props}>
      {children}
    </RadixTooltip.Trigger>
  );
}

function TooltipContent({ className, side = "top", ...props }) {
  return (
    <RadixTooltip.Portal>
      <RadixTooltip.Content
        side={side}
        className={cn(
          "z-50 overflow-hidden rounded-md bg-slate-900 px-3 py-1.5 text-xs text-white shadow-md",
          className,
        )}
        {...props}
      />
    </RadixTooltip.Portal>
  );
}

function TooltipArrow() {
  return <RadixTooltip.Arrow className="fill-slate-900" />;
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, TooltipArrow };