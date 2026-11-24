import { toast as sonnerToast, Toaster } from "sonner";

/**
 * ToastProvider - configures the global Sonner toaster with StockWise styling.
 * Sonner is used instead of Radix toast to keep the bundle small while
 * preserving the same accessible, dismissible notification UX.
 */
function ToastProvider({ children }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        gap={12}
        toastOptions={{
          style: {
            fontFamily:
              "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          },
        }}
      />
    </>
  );
}

/**
 * Re-export the toast helper so callers can use a single import:
 *   import { toast } from "@/components/ui/toast";
 */
export { sonnerToast as toast };

export default ToastProvider;
