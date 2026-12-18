
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  ClipboardList,
  Clock3,
  Wrench,
  CheckCircle2,
  XCircle,
  Search,
  Download,
  Eye,
  RefreshCw,
  X,
  CarFront,
  UserRound,
  Mail,
  Phone,
  Gauge,
  CalendarClock,
  Package,
  AlertCircle,
} from "lucide-react";

import api from "../../api/client";

const PAGE_SIZE = 8;

const EMPTY_STATS = {
  totalBookings: 0,
  pendingReview: 0,
  scheduledToday: 0,
  inService: 0,
  completedToday: 0,
  cancelledRejected: 0,
};

const TABS = [
  "All Bookings",
  "Pending",
  "Confirmed",
  "In Progress",
  "Completed",
  "Rejected / Cancelled",
];

const STATUS_STYLES = {
  Pending: "bg-orange-50 text-orange-700 border-orange-200",
  Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  "In Progress": "bg-purple-50 text-purple-700 border-purple-200",
  Completed: "bg-green-50 text-green-700 border-green-200",
  Rejected: "bg-red-50 text-red-700 border-red-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const STAT_CARDS = [
  {
    key: "totalBookings",
    title: "TOTAL BOOKINGS",
    subtitle: "All booking records",
    badge: "All bookings",
    icon: CalendarDays,
    color: "blue",
  },
  {
    key: "pendingReview",
    title: "PENDING REVIEW",
    subtitle: "Requires admin attention",
    badge: "Action needed",
    icon: ClipboardList,
    color: "orange",
  },
  {
    key: "scheduledToday",
    title: "SCHEDULED TODAY",
    subtitle: "Confirmed appointments",
    badge: "Today's schedule",
    icon: CalendarClock,
    color: "blue",
  },
  {
    key: "inService",
    title: "IN SERVICE",
    subtitle: "Currently in workshop",
    badge: "In progress",
    icon: Wrench,
    color: "purple",
  },
  {
    key: "completedToday",
    title: "COMPLETED TODAY",
    subtitle: "Completed appointments",
    badge: "Today's completed",
    icon: CheckCircle2,
    color: "green",
  },
  {
    key: "cancelledRejected",
    title: "CANCELLED / REJECTED",
    subtitle: "Last seven days",
    badge: "Last 7 days",
    icon: XCircle,
    color: "red",
  },
];

const STAT_COLORS = {
  blue: "bg-blue-50 text-blue-600",
  orange: "bg-orange-50 text-orange-600",
  purple: "bg-purple-50 text-purple-600",
  green: "bg-emerald-50 text-emerald-600",
  red: "bg-red-50 text-red-600",
};

function getCustomerName(customer) {
  if (!customer) return "Unknown customer";

  return (
    customer.fullName ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    "Unknown customer"
  );
}

function getVehicleName(vehicle) {
  if (!vehicle) return "Vehicle unavailable";

  return [vehicle.make, vehicle.model].filter(Boolean).join(" ") ||
    vehicle.model ||
    "Vehicle";
}

function getBookingPackages(booking) {
  return Array.isArray(booking.services) ? booking.services : [];
}

function getPackageName(item) {
  return (
    item?.packageName ||
    item?.servicePackage?.name ||
    "Service package"
  );
}

function getCategoryName(item) {
  return (
    item?.servicePackage?.category?.name ||
    item?.category?.name ||
    "Uncategorized"
  );
}

function getBayType(item) {
  return (
    item?.servicePackage?.bayType ||
    item?.servicePackage?.category?.bayType ||
    "Not assigned"
  );
}

function getBookingAmount(booking) {
  return Number(
    booking.estimatedTotal ??
    booking.laborSubtotal ??
    0
  );
}

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "Time not selected";

  if (/am|pm/i.test(value)) return value;

  const match = String(value).match(/^(\d{1,2}):(\d{2})$/);

  if (!match) return value;

  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getBookingReference(booking) {
  return booking.bookingId || String(booking._id || "").slice(-8).toUpperCase();
}

function StatCard({ stat, value }) {
  const Icon = stat.icon;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="max-w-[130px] text-[9px] font-bold leading-4 tracking-wider text-slate-500">
          {stat.title}
        </p>

        <div className={`rounded-lg p-2 ${STAT_COLORS[stat.color]}`}>
          <Icon size={17} />
        </div>
      </div>

      <h2 className="mt-2 text-2xl font-extrabold text-[#172c43]">
        {value}
      </h2>

      <span className={`mt-2 inline-flex rounded-md px-2 py-1 text-[8px] font-bold ${STAT_COLORS[stat.color]}`}>
        {stat.badge}
      </span>

      <p className="mt-2 text-[9px] text-slate-400">
        {stat.subtitle}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[9px] font-bold ${STATUS_STYLES[status] || "border-slate-200 bg-slate-50 text-slate-600"
      }`}>
      {status || "Unknown"}
    </span>
  );
}

function BookingDetails({ booking, onClose, onAccept, onReject, busyId }) {
  if (!booking) return null;

  const customer = booking.customer;
  const vehicle = booking.vehicle;
  const packages = getBookingPackages(booking);
  const isPending = booking.status === "Pending";
  const isBusy = busyId === booking._id;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-slate-950/50">
      <aside className="flex h-full w-full max-w-xl flex-col overflow-hidden bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#172c43]">
              Booking Details
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Reference: {getBookingReference(booking)}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close booking details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-500">
              BOOKING STATUS
            </span>
            <StatusBadge status={booking.status} />
          </div>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#172c43]">
              <UserRound size={15} /> CUSTOMER DETAILS
            </h3>

            <p className="font-bold text-slate-800">
              {getCustomerName(customer)}
            </p>

            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Mail size={13} />
              {customer?.email || "Email unavailable"}
            </p>

            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Phone size={13} />
              {customer?.phone || "Phone unavailable"}
            </p>

            <p className="mt-2 text-[10px] text-slate-400">
              Customer ID: {customer?.customerId || "Not available"}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#172c43]">
              <CarFront size={15} /> VEHICLE DETAILS
            </h3>

            <p className="font-bold text-slate-800">
              {getVehicleName(vehicle)}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <DetailItem
                label="Registration / Plate"
                value={vehicle?.registrationNumber}
              />
              <DetailItem
                label="Vehicle ID"
                value={vehicle?.vehicleId}
              />
              <DetailItem
                label="Manufacturing Year"
                value={vehicle?.manufacturingYear}
              />
              <DetailItem
                label="Odometer"
                value={
                  vehicle?.currentOdometer != null
                    ? `${vehicle.currentOdometer.toLocaleString()} km`
                    : "Not available"
                }
              />
              <DetailItem label="VIN" value={vehicle?.vin} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#172c43]">
              <Package size={15} /> SERVICE PACKAGES
            </h3>

            <div className="space-y-3">
              {packages.map((item, index) => (
                <div key={`${item.servicePackage?._id || item.sku || index}`} className="rounded-lg bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {getPackageName(item)}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        SKU: {item.sku || item.servicePackage?.sku || "N/A"}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-xs font-bold text-slate-700">
                      {formatCurrency(item.laborCost ?? item.servicePackage?.baseLaborCost)}
                    </p>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500">
                    <span>{getCategoryName(item)}</span>
                    <span>•</span>
                    <span>Bay: {getBayType(item)}</span>
                    <span>•</span>
                    <span>{item.duration ?? item.servicePackage?.duration ?? "N/A"} min</span>
                  </div>
                </div>
              ))}

              {packages.length === 0 && (
                <p className="text-xs text-slate-400">
                  No service packages recorded.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#172c43]">
              <CalendarDays size={15} /> APPOINTMENT DETAILS
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <DetailItem
                label="Appointment Date"
                value={formatDate(booking.appointmentDate)}
              />
              <DetailItem
                label="Appointment Time"
                value={formatTime(booking.timeSlot)}
              />
              <DetailItem
                label="Bay Type"
                value={[...new Set(packages.map(getBayType))].join(", ")}
              />
              <DetailItem
                label="Booking Created"
                value={formatDate(booking.createdAt)}
              />
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <DetailItem
                label="Customer Notes / Symptoms"
                value={booking.notes || "No additional notes"}
              />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 text-xs font-extrabold text-[#172c43]">
              BOOKING ESTIMATE
            </h3>

            <div className="flex justify-between text-xs text-slate-500">
              <span>Labor subtotal</span>
              <span>{formatCurrency(booking.laborSubtotal)}</span>
            </div>

            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>Tax ({booking.taxRate ?? 8}%)</span>
              <span>{formatCurrency(booking.taxAmount)}</span>
            </div>

            <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
              <span className="text-sm font-extrabold text-slate-800">
                Estimated total
              </span>
              <span className="text-base font-extrabold text-orange-600">
                {formatCurrency(getBookingAmount(booking))}
              </span>
            </div>
          </section>
        </div>

        {isPending && (
          <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-slate-50 p-4">
            <button
              onClick={() => onReject(booking)}
              disabled={isBusy}
              className="flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white py-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle size={15} />
              Reject Booking
            </button>

            <button
              onClick={() => onAccept(booking)}
              disabled={isBusy}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#ff711f] py-3 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              <CheckCircle2 size={15} />
              Accept Booking
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-xs font-semibold text-slate-700">
        {value || "Not available"}
      </p>
    </div>
  );
}

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All Bookings");
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = useCallback(async (showToast = false) => {
    try {
      setLoading(true);

      const response = await api.get("/bookings/admin/all");

      const data = response.data || {};
      const records = data.bookings || data.data?.bookings || [];

      setBookings(records);
      setStats({
        ...EMPTY_STATS,
        ...(data.stats || data.data?.stats || {}),
      });

      if (selectedBooking?._id) {
        const refreshed = records.find(
          (item) => item._id === selectedBooking._id
        );
        setSelectedBooking(refreshed || null);
      }

      if (showToast) {
        toast.success("Booking records refreshed.");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load bookings. Please check the server."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedBooking?._id]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const filteredBookings = useMemo(() => {
    let result = [...bookings];

    if (activeTab === "Pending") {
      result = result.filter((item) => item.status === "Pending");
    } else if (activeTab === "Confirmed") {
      result = result.filter((item) => item.status === "Confirmed");
    } else if (activeTab === "In Progress") {
      result = result.filter((item) => item.status === "In Progress");
    } else if (activeTab === "Completed") {
      result = result.filter((item) => item.status === "Completed");
    } else if (activeTab === "Rejected / Cancelled") {
      result = result.filter((item) =>
        ["Rejected", "Cancelled"].includes(item.status)
      );
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();

      result = result.filter((booking) => {
        const customer = getCustomerName(booking.customer);
        const vehicle = getVehicleName(booking.vehicle);
        const packageNames = getBookingPackages(booking)
          .map(getPackageName)
          .join(" ");

        return [
          getBookingReference(booking),
          customer,
          booking.customer?.email,
          booking.customer?.phone,
          vehicle,
          booking.vehicle?.registrationNumber,
          packageNames,
          booking.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      });
    }

    return result;
  }, [bookings, activeTab, search]);

  const tabCounts = useMemo(() => ({
    "All Bookings": bookings.length,
    Pending: bookings.filter((item) => item.status === "Pending").length,
    Confirmed: bookings.filter((item) => item.status === "Confirmed").length,
    "In Progress": bookings.filter((item) => item.status === "In Progress").length,
    Completed: bookings.filter((item) => item.status === "Completed").length,
    "Rejected / Cancelled": bookings.filter((item) =>
      ["Rejected", "Cancelled"].includes(item.status)
    ).length,
  }), [bookings]);

  const pageCount = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, pageCount);

  const paginatedBookings = filteredBookings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const changeStatus = async (booking, status) => {
    if (!booking?._id || busyId) return;

    const action = status === "Confirmed" ? "accept" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} booking ${getBookingReference(booking)}?`
    );

    if (!confirmed) return;

    try {
      setBusyId(booking._id);

      const response = await api.patch(
        `/bookings/${booking._id}/status`,
        { status }
      );

      const updatedBooking =
        response.data?.booking ||
        response.data?.data?.booking;

      setBookings((previous) =>
        previous.map((item) =>
          item._id === booking._id
            ? updatedBooking || { ...item, status }
            : item
        )
      );

      setSelectedBooking((previous) =>
        previous?._id === booking._id
          ? updatedBooking || { ...previous, status }
          : previous
      );

      toast.success(
        response.data?.message ||
        (status === "Confirmed"
          ? "Booking accepted successfully."
          : "Booking rejected successfully.")
      );

      await fetchBookings();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        `Unable to ${action} this booking.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = () => {
    if (filteredBookings.length === 0) {
      toast.error("There are no bookings to export.");
      return;
    }

    const headers = [
      "Booking ID",
      "Customer",
      "Email",
      "Phone",
      "Vehicle",
      "Registration Number",
      "Service Packages",
      "Appointment Date",
      "Appointment Time",
      "Bay Type",
      "Estimated Total",
      "Status",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredBookings.map((booking) => [
      getBookingReference(booking),
      getCustomerName(booking.customer),
      booking.customer?.email,
      booking.customer?.phone,
      getVehicleName(booking.vehicle),
      booking.vehicle?.registrationNumber,
      getBookingPackages(booking).map(getPackageName).join("; "),
      formatDate(booking.appointmentDate),
      formatTime(booking.timeSlot),
      [...new Set(getBookingPackages(booking).map(getBayType))].join("; "),
      getBookingAmount(booking),
      booking.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "vehicle-service-bookings.csv";
    link.click();

    URL.revokeObjectURL(url);
    toast.success("Booking report exported successfully.");
  };

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-4">
      {/* PAGE HEADING */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#172c43] sm:text-2xl">
            Booking Management
          </h1>

          <p className="mt-1 text-[10px] text-slate-500 sm:text-xs">
            Review customer bookings, service packages, vehicles and appointments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fetchBookings(true)}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 rounded-lg bg-[#102b43] px-3 py-2 text-[10px] font-semibold text-white hover:bg-[#183d5b]"
          >
            <Download size={13} />
            Export Report
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {STAT_CARDS.map((stat) => (
          <StatCard
            key={stat.key}
            stat={stat}
            value={stats[stat.key] ?? 0}
          />
        ))}
      </section>

      {/* SEARCH AND FILTERS */}
      <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search booking ID, customer, email, phone, vehicle plate or package..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <div className="mt-3 flex gap-1 overflow-x-auto border-b border-slate-100 pb-2">
          {TABS.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-bold transition ${activeTab === tab
                ? "bg-[#102b43] text-white"
                : "text-slate-500 hover:bg-slate-100"
                }`}
            >
              {tab}

              <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${activeTab === tab
                ? "bg-orange-500 text-white"
                : "bg-slate-100 text-slate-600"
                }`}>
                {tabCounts[tab] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* BOOKINGS TABLE */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#172c43]">
              Service Bookings
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Booking records retrieved from MongoDB
            </p>
          </div>

          <span className="text-[10px] font-semibold text-slate-500">
            {filteredBookings.length} record(s)
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center gap-2 text-xs text-slate-500">
            <RefreshCw size={16} className="animate-spin" />
            Loading bookings...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead className="bg-slate-50">
                <tr className="text-[9px] font-extrabold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Customer & Contact</th>
                  <th className="px-4 py-3">Vehicle & Plate</th>
                  <th className="px-4 py-3">Service Package</th>
                  <th className="px-4 py-3">Scheduled & Bay</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paginatedBookings.map((booking) => {
                  const packages = getBookingPackages(booking);
                  const isPending = booking.status === "Pending";
                  const isBusy = busyId === booking._id;

                  return (
                    <tr key={booking._id} className="align-top transition hover:bg-slate-50/70">
                      <td className="px-4 py-4">
                        <p className="text-[10px] font-extrabold text-[#172c43]">
                          {getBookingReference(booking)}
                        </p>
                        <p className="mt-1 text-[9px] text-slate-400">
                          {formatDate(booking.createdAt)}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="max-w-[180px] text-[10px] font-bold text-slate-800">
                          {getCustomerName(booking.customer)}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-500">
                          <Mail size={10} />
                          {booking.customer?.email || "No email"}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-500">
                          <Phone size={10} />
                          {booking.customer?.phone || "No phone"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-[10px] font-bold text-slate-800">
                          {getVehicleName(booking.vehicle)}
                        </p>
                        <p className="mt-1 inline-flex rounded bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-600">
                          {booking.vehicle?.registrationNumber || "No plate"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="max-w-[210px] space-y-2">
                          {packages.map((item, index) => (
                            <div key={`${item.servicePackage?._id || item.sku || index}`}>
                              <p className="text-[10px] font-bold text-slate-800">
                                {getPackageName(item)}
                              </p>
                              <p className="mt-0.5 text-[9px] text-slate-500">
                                {getCategoryName(item)}
                              </p>
                            </div>
                          ))}

                          <p className="border-t border-slate-100 pt-1 text-[9px] font-bold text-orange-600">
                            {formatCurrency(getBookingAmount(booking))}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-700">
                          <CalendarDays size={11} />
                          {formatDate(booking.appointmentDate)}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-500">
                          <Clock3 size={11} />
                          {formatTime(booking.timeSlot)}
                        </p>
                        <p className="mt-1 text-[9px] text-slate-500">
                          Bay: {[...new Set(packages.map(getBayType))].join(", ") || "Not assigned"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={booking.status} />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            title="View booking details"
                            onClick={() => setSelectedBooking(booking)}
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          >
                            <Eye size={14} />
                          </button>

                          {isPending && (
                            <>
                              <button
                                type="button"
                                title="Accept booking"
                                disabled={isBusy}
                                onClick={() => changeStatus(booking, "Confirmed")}
                                className="rounded-lg border border-green-200 bg-green-50 p-2 text-green-700 hover:bg-green-100 disabled:opacity-50"
                              >
                                <CheckCircle2 size={14} />
                              </button>

                              <button
                                type="button"
                                title="Reject booking"
                                disabled={isBusy}
                                onClick={() => changeStatus(booking, "Rejected")}
                                className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-16 text-center">
                      <AlertCircle size={25} className="mx-auto text-slate-300" />
                      <p className="mt-3 text-xs font-bold text-slate-600">
                        No bookings found
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        There are no records matching your search or selected status.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && filteredBookings.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
            <p className="text-[9px] text-slate-500">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}
              {" "}to {Math.min(currentPage * PAGE_SIZE, filteredBookings.length)}
              {" "}of {filteredBookings.length} bookings
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded border border-slate-200 px-3 py-1.5 text-[9px] text-slate-600 disabled:opacity-40"
              >
                Previous
              </button>

              <span className="px-2 text-[9px] font-bold text-slate-600">
                Page {currentPage} / {pageCount}
              </span>

              <button
                type="button"
                disabled={currentPage >= pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                className="rounded border border-slate-200 px-3 py-1.5 text-[9px] text-slate-600 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* DETAILS DRAWER */}
      {selectedBooking && (
        <BookingDetails
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onAccept={(booking) => changeStatus(booking, "Confirmed")}
          onReject={(booking) => changeStatus(booking, "Rejected")}
          busyId={busyId}
        />
      )}
    </div>
  );
}
