
import { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarPlus,
  ClipboardList,
  UserRound,
  LogOut,
  LoaderCircle,
  CarFront,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../api/client";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/customer/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Book a Service",
    path: "/customer/book-service",
    icon: CalendarPlus,
  },
  {
    label: "My Bookings",
    path: "/customer/bookings",
    icon: ClipboardList,
    showCount: true,
  },
  {
    label: "My Profile",
    path: "/customer/profile",
    icon: UserRound,
  },
];

const getInitials = (user) => {
  const first = user?.firstName?.trim()?.[0] || "";
  const last = user?.lastName?.trim()?.[0] || "";

  if (first || last) {
    return `${first}${last}`.toUpperCase();
  }

  return (
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "CU"
  );
};

const getFullName = (user) => {
  if (!user) return "Customer";

  return (
    user.fullName ||
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email ||
    "Customer"
  );
};

export default function CustomerSidebar({
  mobileOpen = false,
  onClose,
}) {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [bookingCount, setBookingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadSidebarData = useCallback(async () => {
    try {
      const [profileResponse, bookingsResponse] = await Promise.allSettled([
        api.get("/auth/me"),
        api.get("/bookings/my-bookings"),
      ]);

      if (profileResponse.status === "fulfilled") {
        const profileData = profileResponse.value.data;

        setCustomer(
          profileData?.user ||
          profileData?.data?.user ||
          profileData?.profile ||
          null
        );
      } else {
        console.error(
          "Customer profile loading error:",
          profileResponse.reason
        );
      }

      if (bookingsResponse.status === "fulfilled") {
        const bookingData =
          bookingsResponse.value.data?.data?.bookings ||
          bookingsResponse.value.data?.bookings ||
          [];

        setBookingCount(
          Array.isArray(bookingData) ? bookingData.length : 0
        );
      } else {
        console.error(
          "Customer bookings loading error:",
          bookingsResponse.reason
        );
      }
    } catch (error) {
      console.error("Sidebar loading error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSidebarData();
  }, [loadSidebarData]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await api.post("/auth/logout");

      toast.success("Logged out successfully.");

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to log out. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  };

  const closeMobileSidebar = () => {
    onClose?.();
  };

  const fullName = getFullName(customer);
  const initials = getInitials(customer);

  return (
    <>
      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[190px] flex-col border-r border-[#dce0e6] bg-white transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* LOGO */}
        <div className="flex h-[53px] items-center justify-between border-b border-[#e5e7eb] px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#102338] text-xs font-extrabold text-white">
              A
            </div>

            <div>
              <h2 className="text-[13px] font-extrabold leading-none text-[#102338]">
                Auto<span className="text-[#ed5b00]">Care</span>
              </h2>

              <p className="mt-1 text-[6px] font-bold tracking-[1px] text-slate-500">
                SERVICE & REPAIR
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeMobileSidebar}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1 px-3 py-5">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMobileSidebar}
                className={({ isActive }) =>
                  `flex min-h-[37px] items-center gap-2.5 rounded-lg px-2.5 text-[11px] font-semibold transition ${isActive
                    ? "bg-[#b9d8ff] text-[#102338]"
                    : "text-[#333d49] hover:bg-slate-100"
                  }`
                }
              >
                <Icon size={15} />

                <span className="flex-1">{item.label}</span>

                {item.showCount && bookingCount > 0 && (
                  <span className="flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#e8effb] px-1 text-[9px] font-bold text-[#456b98]">
                    {bookingCount > 99 ? "99+" : bookingCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* CUSTOMER ACCOUNT */}
        <div className="border-t border-[#e5e7eb] p-3">
          <NavLink
            to="/customer/profile"
            onClick={closeMobileSidebar}
            className="flex items-center gap-2 rounded-lg border border-[#dce5f4] bg-[#f0f4fc] p-2"
          >
            <div className="flex h-[29px] w-[29px] shrink-0 items-center justify-center rounded-full bg-[#102338] text-[10px] font-bold text-white">
              {loading ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                initials
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold text-[#142943]">
                {loading ? "Loading..." : fullName}
              </p>

              <p className="text-[9px] text-[#606a78]">
                {customer?.role === "customer" ? "Vehicle Owner" : "Customer"}
              </p>
            </div>
          </NavLink>

          {/* LOGOUT */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-3 flex h-9 w-full items-center gap-2 rounded-md px-2 text-[12px] text-[#555a62] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
          >
            {loggingOut ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <LogOut size={15} />
            )}

            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}
