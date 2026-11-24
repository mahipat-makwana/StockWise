import * as RadixSelect from "@radix-ui/react-select";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "./utils";

function Select({ ...props }) {
  return <RadixSelect.Root {...props} />;
}

function SelectTrigger({ children, className, ...props }) {
  return (
    <RadixSelect.Trigger
      className={cn(
        "flex h-9 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
      <RadixSelect.Icon>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </RadixSelect.Icon>
    </RadixSelect.Trigger>
  );
}

function SelectValue({ ...props }) {
  return <RadixSelect.Value {...props} />;
}

function SelectContent({
  children,
  className,
  position = "popper",
  ...props
}) {
  return (
    <RadixSelect.Portal>
      <RadixSelect.Content
        position={position}
        className={cn(
          "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border border-slate-200 bg-white text-slate-900 shadow-md",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=top]:translate-y-[-1px]",
          className,
        )}
        {...props}
      >
        <RadixSelect.ScrollUpButton className="flex cursor-default items-center justify-center py-1 text-slate-400">
          <ChevronUp className="h-4 w-4" />
        </RadixSelect.ScrollUpButton>
        <RadixSelect.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]",
          )}
        >
          {children}
        </RadixSelect.Viewport>
        <RadixSelect.ScrollDownButton className="flex cursor-default items-center justify-center py-1 text-slate-400">
          <ChevronDown className="h-4 w-4" />
        </RadixSelect.ScrollDownButton>
      </RadixSelect.Content>
    </RadixSelect.Portal>
  );
}

function SelectLabel({ className, ...props }) {
  return (
    <RadixSelect.Label
      className={cn("py-1.5 pl-8 pr-2 text-xs font-semibold text-slate-500", className)}
      {...props}
    />
  );
}

function SelectItem({ children, className, ...props }) {
  return (
    <RadixSelect.Item
      className={cn(
        "relative flex cursor-default select-none rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-slate-100 focus:text-slate-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <RadixSelect.ItemIndicator className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <ChevronDown className="h-4 w-4" />
      </RadixSelect.ItemIndicator>
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
    </RadixSelect.Item>
  );
}

function SelectSeparator({ className, ...props }) {
  return (
    <RadixSelect.Separator
      className={cn("-mx-1 my-1 h-px bg-slate-100", className)}
      {...props}
    />
  );
}

const SelectGroup = RadixSelect.Group;
const SelectScrollUpButton = RadixSelect.ScrollUpButton;
const SelectScrollDownButton = RadixSelect.ScrollDownButton;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
};
