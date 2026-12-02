import { useState } from "react";
import Sidebar from "./sidebar";
import Navbar from "./navbar";

/**
 * AppShell wraps authenticated pages with a responsive sidebar and navbar.
 * The sidebar overlays content on mobile and takes its own column on desktop.
 */
function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-screen-2xl px-3 py-5 sm:px-6 sm:py-7 2xl:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppShell;
