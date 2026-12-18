
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CircleHelp,
  Bell,
  ChevronDown,
  UserRound,
  LogOut,
  CalendarDays,
  Clock3,
  CheckCircle2,
  LoaderCircle,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../api/client";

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

const getFullName = (user) =>
  user?.fullName ||
  [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
  user?.email ||
  "Customer";

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getPageTitle = (pathname) => {
  const pages = [
    ["/customer/dashboard", "Overview"],
    ["/customer/book-service", "Book a Service"],
    ["/customer/bookings", "My Bookings"],
    ["/customer/profile", "My Profile"],
    ["/customer/vehicles", "My Vehicles"],
    ["/customer/support", "Support"],
  ];

  const match = pages.find(([path]) => pathname.startsWith(path));

  return match?.[1] || "Overview";
};

const getNotificationMessage = (booking) => {
  switch (booking.status) {
    case "Pending":
      return "Your booking is waiting for workshop approval.";

    case "Confirmed":
      return "Your service booking has been confirmed.";

    case "In Progress":
      return "Your vehicle service is currently in progress.";

    case "Completed":
      return "Your vehicle service has been completed.";

    case "Cancelled":
      return "Your booking has been cancelled.";

    case "Rejected":
      return "Your booking was not approved.";

    default:
      return `Booking status: ${booking.status || "Updated"}`;
  }
};

export default function CustomerTopbar({ onSearch }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [customer, setCustomer] = useState(null);
  const [bookings, setBookings] = useState([]);

  const [accountOpen, setAccountOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadTopbarData = useCallback(async () => {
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
          "Topbar profile error:",
          profileResponse.reason
        );
      }

      if (bookingsResponse.status === "fulfilled") {
        const bookingData =
          bookingsResponse.value.data?.data?.bookings ||
          bookingsResponse.value.data?.bookings ||
          [];

        setBookings(
          Array.isArray(bookingData) ? bookingData : []
        );
      } else {
        console.error(
          "Topbar bookings error:",
          bookingsResponse.reason
        );
      }
    } catch (error) {
      console.error("Topbar data loading error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopbarData();
  }, [loadTopbarData]);

  const updateSearch = (event) => {
    const value = event.target.value;

    setSearch(value);
    onSearch?.(value);
  };

  const notifications = useMemo(() => {
    return [...bookings]
      .filter((booking) =>
        ["Pending", "Confirmed", "In Progress"].includes(
          booking.status
        )
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.appointmentDate).getTime() -
          new Date(a.createdAt || a.appointmentDate).getTime()
      )
      .slice(0, 5);
  }, [bookings]);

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

  const fullName = getFullName(customer);
  const initials = getInitials(customer);
  const pageTitle = getPageTitle(location.pathname);

  const notificationCount = notifications.length;

  return (
    <header className="sticky top-0 z-30 flex min-h-[53px] flex-wrap items-center justify-between gap-3 border-b border-[#dce0e6] bg-white px-4 py-2 sm:px-6 lg:px-[26px]">
      {/* PAGE TITLE */}
      <div className="flex items-center gap-2 pl-10 text-[11px] sm:pl-0 sm:text-xs">
        <span className="text-[#565b64]">Customer Portal</span>

        <span className="text-slate-400">/</span>

        <span className="font-bold text-[#142943]">
          {pageTitle}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
        {/* SUPPORT */}
        <Link
          to="/customer/support"
          className="inline-flex items-center gap-1 text-[11px] text-[#4e535b] hover:text-[#ff681c]"
        >
          <CircleHelp size={14} />

          <span className="hidden md:inline">Support</span>
        </Link>

        {/* NOTIFICATIONS */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => {
              setNotificationsOpen((value) => !value);
              setAccountOpen(false);
            }}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#4c535c] hover:bg-slate-100"
          >
            <Bell size={17} />

            {notificationCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#ed5b00] px-1 text-[8px] font-bold text-white">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-10 z-50 w-[290px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-3">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800">
                    Notifications
                  </h3>

                  <p className="mt-1 text-[9px] text-slate-500">
                    Your latest active bookings
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                  aria-label="Close notifications"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="max-h-[320px] overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center gap-2 p-5 text-xs text-slate-500">
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-5 text-center">
                    <CheckCircle2
                      size={24}
                      className="mx-auto text-emerald-500"
                    />

                    <p className="mt-2 text-xs font-semibold text-slate-700">
                      You're all caught up!
                    </p>

                    <p className="mt-1 text-[10px] text-slate-500">
                      You have no active booking notifications.
                    </p>
                  </div>
                ) : (
                  notifications.map((booking) => (
                    <button
                      type="button"
                      key={booking._id || booking.bookingId}
                      onClick={() => {
                        setNotificationsOpen(false);

                        navigate("/customer/bookings", {
                          state: {
                            bookingId:
                              booking.bookingId || booking._id,
                          },
                        });
                      }}
                      className="flex w-full items-start gap-3 border-b border-slate-100 p-3 text-left transition hover:bg-slate-50"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#456b98]">
                        {booking.status === "Pending" ? (
                          <Clock3 size={15} />
                        ) : (
                          <CalendarDays size={15} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="break-all text-[10px] font-bold text-slate-800">
                          Booking #{booking.bookingId || booking._id}
                        </p>

                        <p className="mt-1 text-[10px] leading-4 text-slate-600">
                          {getNotificationMessage(booking)}
                        </p>

                        <p className="mt-1 text-[9px] text-slate-400">
                          Appointment:{" "}
                          {formatDate(booking.appointmentDate)}
                        </p>

                        <span className="mt-1 inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">
                          {booking.status}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  navigate("/customer/bookings");
                }}
                className="w-full border-t border-slate-100 p-3 text-center text-[10px] font-bold text-[#ed5b00] hover:bg-slate-50"
              >
                View All Bookings
              </button>
            </div>
          )}
        </div>

        {/* CUSTOMER ACCOUNT */}
        <div className="relative border-l border-[#e0e3e9] pl-3">
          <button
            type="button"
            aria-expanded={accountOpen}
            onClick={() => {
              setAccountOpen((value) => !value);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-[29px] w-[29px] shrink-0 items-center justify-center rounded-full bg-[#0b2035] text-[10px] font-bold text-white">
              {loading ? (
                <LoaderCircle
                  size={13}
                  className="animate-spin"
                />
              ) : (
                initials
              )}
            </span>

            <span className="hidden leading-tight md:block">
              <span className="block max-w-[140px] truncate text-[11px] font-bold text-[#152941]">
                {loading ? "Loading..." : fullName}
              </span>

              <span className="block text-[9px] font-semibold text-[#ff681c]">
                {customer?.customerId ||
                  (customer?.role === "customer"
                    ? "Customer"
                    : "Account")}
              </span>
            </span>

            <ChevronDown
              size={13}
              className="text-slate-500"
            />
          </button>

          {accountOpen && (
            <div className="absolute right-0 top-10 z-50 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="truncate text-[11px] font-bold text-slate-800">
                  {fullName}
                </p>

                <p className="truncate text-[9px] text-slate-500">
                  {customer?.email || ""}
                </p>
              </div>

              <Link
                to="/customer/profile"
                onClick={() => setAccountOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[11px] text-slate-700 hover:bg-slate-50"
              >
                <UserRound size={14} />
                My Profile
              </Link>

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-[11px] text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                {loggingOut ? (
                  <LoaderCircle
                    size={14}
                    className="animate-spin"
                  />
                ) : (
                  <LogOut size={14} />
                )}

                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
