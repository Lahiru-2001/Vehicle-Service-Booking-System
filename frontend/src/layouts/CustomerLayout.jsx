
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";

import CustomerSidebar from "../components/customer/CustomerSidebar";
import CustomerTopbar from "../components/customer/CustomerTopbar";

export default function CustomerLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <CustomerSidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="min-h-screen lg:ml-[190px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="absolute left-3 top-3 z-40 rounded-md p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>

          <CustomerTopbar />
        </div>

        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
