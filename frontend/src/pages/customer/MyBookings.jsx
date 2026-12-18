
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Download,
  Eye,
  FileText,
  Gauge,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Wrench,
  X,
} from "lucide-react";

import api from "../../api/client";

const PAGE_SIZE = 8;

const FILTERS = [
  "All",
  "Pending",
  "Confirmed",
  "In Progress",
  "Completed",
  "Cancelled",
  "Rejected",
];

const currency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function formatDate(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getCustomerName(customer) {
  if (!customer) return "Customer";

  return (
    customer.fullName ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    "Customer"
  );
}

function getVehicleName(vehicle) {
  if (!vehicle) return "Vehicle details unavailable";

  return [vehicle.manufacturingYear, vehicle.make, vehicle.model]
    .filter(Boolean)
    .join(" ") || vehicle.model || "Vehicle";
}

function getBookingPackages(booking) {
  return Array.isArray(booking?.services) ? booking.services : [];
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
    item?.servicePackage?.categoryName ||
    "Uncategorized"
  );
}

function getStatusStyle(status) {
  const styles = {
    Pending: "border-amber-200 bg-amber-50 text-amber-700",
    Confirmed: "border-blue-200 bg-blue-50 text-blue-700",
    "In Progress": "border-orange-200 bg-orange-50 text-orange-700",
    Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Cancelled: "border-slate-200 bg-slate-100 text-slate-600",
    Rejected: "border-red-200 bg-red-50 text-red-700",
  };

  return styles[status] || "border-slate-200 bg-slate-50 text-slate-600";
}

function getPaymentStyle(status) {
  if (status === "Paid") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === "Refunded") {
    return "border-purple-200 bg-purple-50 text-purple-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(
        status,
      )}`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status || "Unknown"}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, iconClass }) {
  return (
    <article className="rounded-xl border border-[#dce3ed] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#102338]">
            {value}
          </p>
          <p className="mt-1 text-[10px] text-slate-500">{description}</p>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={19} />
        </div>
      </div>
    </article>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col justify-between gap-1 border-b border-slate-100 py-2.5 sm:flex-row sm:gap-4">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="break-words text-xs font-semibold text-[#102338] sm:max-w-[65%] sm:text-right">
        {value || "Not provided"}
      </span>
    </div>
  );
}

function BookingDetailsModal({ booking, onClose }) {
  if (!booking) return null;

  const customer = booking.customer || {};
  const vehicle = booking.vehicle || {};
  const services = getBookingPackages(booking);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#071525]/60 p-3 backdrop-blur-[2px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-details-title"
        className="my-5 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 bg-[#102338] px-5 py-5 text-white sm:px-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-orange-300">
              Booking details
            </p>
            <h2
              id="booking-details-title"
              className="mt-1 break-all text-lg font-extrabold"
            >
              {booking.bookingId || booking._id}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Created {formatDateTime(booking.createdAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking details"
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X size={19} />
          </button>
        </header>

        <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-2">
          <div className="space-y-5">
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102338]">
                <UserRound size={16} className="text-[#ed5b00]" />
                Customer information
              </h3>
              <div className="rounded-xl border border-slate-200 px-3">
                <DetailRow label="Customer ID" value={customer.customerId} />
                <DetailRow label="Full name" value={getCustomerName(customer)} />
                <DetailRow label="Email" value={customer.email} />
                <DetailRow label="Phone" value={customer.phone} />
                <DetailRow
                  label="Residential address"
                  value={customer.residentialAddress}
                />
                <DetailRow
                  label="Driving licence"
                  value={customer.drivingLicenseNumber}
                />
              </div>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102338]">
                <CarFront size={17} className="text-[#ed5b00]" />
                Vehicle information
              </h3>
              <div className="rounded-xl border border-slate-200 px-3">
                <DetailRow label="Vehicle ID" value={vehicle.vehicleId} />
                <DetailRow label="Vehicle" value={getVehicleName(vehicle)} />
                <DetailRow
                  label="Registration number"
                  value={vehicle.registrationNumber}
                />
                <DetailRow label="VIN" value={vehicle.vin} />
                <DetailRow
                  label="Manufacturing year"
                  value={vehicle.manufacturingYear}
                />
                <DetailRow
                  label="Current odometer"
                  value={
                    vehicle.currentOdometer != null
                      ? `${Number(vehicle.currentOdometer).toLocaleString()} km`
                      : "Not provided"
                  }
                />
                <DetailRow label="Drivetrain" value={vehicle.drivetrain} />
                <DetailRow label="Fuel type" value={vehicle.fuelType} />
                <DetailRow label="Primary driver" value={vehicle.primaryDriver} />
                <DetailRow label="Vehicle status" value={vehicle.status} />
              </div>
            </section>
          </div>

          <div className="space-y-5">
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102338]">
                <Package size={16} className="text-[#ed5b00]" />
                Selected service packages ({services.length})
              </h3>

              <div className="space-y-3">
                {services.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
                    No service package details are available for this booking.
                  </p>
                ) : (
                  services.map((item, index) => {
                    const servicePackage = item.servicePackage || {};
                    const category = servicePackage.category || {};

                    return (
                      <article
                        key={`${item.sku || servicePackage._id || index}-${index}`}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#ed5b00]">
                              {category.name || "Service category"}
                            </p>
                            <h4 className="mt-1 text-sm font-extrabold text-[#102338]">
                              {getPackageName(item)}
                            </h4>
                            <p className="mt-1 text-[10px] text-slate-500">
                              SKU: {item.sku || servicePackage.sku || "N/A"}
                            </p>
                          </div>

                          <p className="shrink-0 text-xs font-extrabold text-[#102338]">
                            {currency(
                              item.laborCost ?? servicePackage.baseLaborCost,
                            )}
                          </p>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                          <div className="rounded-lg bg-slate-50 p-2">
                            <span className="block text-slate-500">Duration</span>
                            <strong className="mt-1 block text-[#102338]">
                              {item.duration ?? servicePackage.duration ?? "N/A"}{" "}
                              minutes
                            </strong>
                          </div>
                          <div className="rounded-lg bg-slate-50 p-2">
                            <span className="block text-slate-500">Bay type</span>
                            <strong className="mt-1 block text-[#102338]">
                              {servicePackage.bayType ||
                                category.bayType ||
                                "Not assigned"}
                            </strong>
                          </div>
                        </div>

                        {servicePackage.description && (
                          <p className="mt-3 text-xs leading-5 text-slate-600">
                            {servicePackage.description}
                          </p>
                        )}

                        {servicePackage.certification && (
                          <p className="mt-2 text-[10px] text-slate-500">
                            Certification: {servicePackage.certification}
                          </p>
                        )}

                        {Array.isArray(servicePackage.checkpoints) &&
                          servicePackage.checkpoints.length > 0 && (
                            <div className="mt-3">
                              <p className="mb-2 text-[10px] font-bold text-[#102338]">
                                Service checkpoints
                              </p>
                              <ul className="space-y-1.5">
                                {servicePackage.checkpoints.map(
                                  (checkpoint, checkpointIndex) => (
                                    <li
                                      key={checkpointIndex}
                                      className="flex items-start gap-2 text-[10px] text-slate-600"
                                    >
                                      <CheckCircle2
                                        size={13}
                                        className="mt-0.5 shrink-0 text-emerald-600"
                                      />
                                      {checkpoint.text || checkpoint}
                                    </li>
                                  ),
                                )}
                              </ul>
                            </div>
                          )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102338]">
                <CalendarDays size={16} className="text-[#ed5b00]" />
                Appointment information
              </h3>
              <div className="rounded-xl border border-slate-200 px-3">
                <DetailRow
                  label="Appointment date"
                  value={formatDate(booking.appointmentDate)}
                />
                <DetailRow label="Time slot" value={booking.timeSlot} />
                <DetailRow label="Booking status" value={booking.status} />
                <DetailRow
                  label="Payment status"
                  value={booking.paymentStatus}
                />
                <DetailRow
                  label="Last updated"
                  value={formatDateTime(booking.updatedAt)}
                />
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-orange-100 bg-orange-50/60 p-4 lg:col-span-2">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#102338]">
              <CreditCard size={16} className="text-[#ed5b00]" />
              Booking price summary
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[10px] text-slate-500">Labor subtotal</p>
                <p className="mt-1 text-sm font-bold text-[#102338]">
                  {currency(booking.laborSubtotal)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">
                  Tax ({Number(booking.taxRate || 0)}%)
                </p>
                <p className="mt-1 text-sm font-bold text-[#102338]">
                  {currency(booking.taxAmount)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Estimated total</p>
                <p className="mt-1 text-lg font-extrabold text-[#ed5b00]">
                  {currency(booking.estimatedTotal)}
                </p>
              </div>
            </div>

            {booking.notes && (
              <div className="mt-4 border-t border-orange-200 pt-3">
                <p className="text-[10px] font-bold text-[#102338]">
                  Customer notes
                </p>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                  {booking.notes}
                </p>
              </div>
            )}
          </section>
        </div>

        <footer className="flex justify-end border-t border-slate-100 px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#102338] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1b3b59]"
          >
            Close details
          </button>
        </footer>
      </section>
    </div>
  );
}

function exportBookingsCsv(bookings) {
  const headers = [
    "Booking ID",
    "Customer",
    "Vehicle",
    "Registration Number",
    "Service Packages",
    "Appointment Date",
    "Time Slot",
    "Status",
    "Payment Status",
    "Labor Subtotal",
    "Tax",
    "Estimated Total",
  ];

  const rows = bookings.map((booking) => [
    booking.bookingId || booking._id,
    getCustomerName(booking.customer),
    getVehicleName(booking.vehicle),
    booking.vehicle?.registrationNumber,
    getBookingPackages(booking).map(getPackageName).join("; "),
    booking.appointmentDate,
    booking.timeSlot,
    booking.status,
    booking.paymentStatus,
    booking.laborSubtotal,
    booking.taxAmount,
    booking.estimatedTotal,
  ]);

  const escapeCsv = (value) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "my-booking-history.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setApiError("");

    try {
      const response = await api.get("/bookings/my-bookings");

      const result =
        response.data?.data?.bookings ??
        response.data?.bookings ??
        [];

      if (!Array.isArray(result)) {
        throw new Error("The server returned an invalid bookings response.");
      }

      setBookings(result);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to load your bookings. Please try again.";

      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const counts = useMemo(() => {
    const result = {
      All: bookings.length,
      Pending: 0,
      Confirmed: 0,
      "In Progress": 0,
      Completed: 0,
      Cancelled: 0,
      Rejected: 0,
    };

    bookings.forEach((booking) => {
      if (Object.prototype.hasOwnProperty.call(result, booking.status)) {
        result[booking.status] += 1;
      }
    });

    return result;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus =
        activeFilter === "All" || booking.status === activeFilter;

      const vehicle = booking.vehicle || {};
      const customer = booking.customer || {};
      const packageText = getBookingPackages(booking)
        .map((item) => `${getPackageName(item)} ${getCategoryName(item)} ${item.sku || ""}`)
        .join(" ");

      const searchableText = [
        booking.bookingId,
        booking.status,
        booking.paymentStatus,
        booking.timeSlot,
        vehicle.registrationNumber,
        vehicle.make,
        vehicle.model,
        vehicle.vehicleId,
        getCustomerName(customer),
        customer.email,
        customer.phone,
        packageText,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!query || searchableText.includes(query));
    });
  }, [bookings, activeFilter, searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [activeFilter, searchTerm]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE),
  );

  const safePage = Math.min(page, totalPages);

  const pageBookings = filteredBookings.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const totalEstimatedValue = useMemo(
    () =>
      bookings.reduce(
        (total, booking) => total + Number(booking.estimatedTotal || 0),
        0,
      ),
    [bookings],
  );

  const upcomingBooking = useMemo(() => {
    const now = new Date();

    return bookings
      .filter(
        (booking) =>
          ["Pending", "Confirmed"].includes(booking.status) &&
          booking.appointmentDate &&
          new Date(booking.appointmentDate) >=
          new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      )
      .sort(
        (a, b) =>
          new Date(a.appointmentDate) - new Date(b.appointmentDate),
      )[0];
  }, [bookings]);

  const handleExport = () => {
    if (filteredBookings.length === 0) {
      toast.error("There are no bookings to export.");
      return;
    }

    exportBookingsCsv(filteredBookings);
    toast.success("Booking history exported.");
  };

  return (
    <div className="min-h-full bg-[#EFF4FF] px-3 py-5 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-[1500px]">
        {/* Page heading */}
        <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#102338] sm:text-3xl">
              My Bookings
            </h1>

            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
              View your service history, selected packages, vehicle
              information, appointment details and booking payments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fetchBookings(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#102338] transition hover:border-slate-400 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={loading || filteredBookings.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#102338] transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => navigate("/customer/book-service")}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#ed5b00] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#d94f00]"
            >
              <Wrench size={14} />
              Book a Service
            </button>
          </div>
        </section>

        {/* Error state */}
        {apiError && !loading && (
          <div
            role="alert"
            className="mt-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 text-xs leading-5 text-red-700">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{apiError}</span>
            </div>

            <button
              type="button"
              onClick={() => fetchBookings()}
              className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total bookings"
            value={counts.All}
            description="All your service requests"
            icon={FileText}
            iconClass="bg-blue-50 text-blue-700"
          />

          <SummaryCard
            title="Pending approval"
            value={counts.Pending}
            description="Waiting for workshop review"
            icon={Clock3}
            iconClass="bg-amber-50 text-amber-700"
          />

          <SummaryCard
            title="Confirmed / In progress"
            value={counts.Confirmed + counts["In Progress"]}
            description="Bookings being prepared or serviced"
            icon={Wrench}
            iconClass="bg-orange-50 text-orange-700"
          />

          <SummaryCard
            title="Completed"
            value={counts.Completed}
            description="Successfully completed services"
            icon={CheckCircle2}
            iconClass="bg-emerald-50 text-emerald-700"
          />
        </section>

        {/* Upcoming appointment */}
        {!loading && upcomingBooking && (
          <section className="mt-5 overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <CalendarDays size={19} />
                </div>

                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700">
                    Your next appointment
                  </p>
                  <h2 className="mt-1 text-sm font-extrabold text-[#102338]">
                    {getBookingPackages(upcomingBooking)
                      .map(getPackageName)
                      .join(", ") || "Vehicle service appointment"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {getVehicleName(upcomingBooking.vehicle)} ·{" "}
                    {upcomingBooking.vehicle?.registrationNumber || "No plate"}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <CalendarDays size={13} />
                    {formatDate(upcomingBooking.appointmentDate)}
                    <span className="mx-1">·</span>
                    <Clock3 size={13} />
                    {upcomingBooking.timeSlot || "Time not set"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                <StatusBadge status={upcomingBooking.status} />
                <button
                  type="button"
                  onClick={() => setSelectedBooking(upcomingBooking)}
                  className="text-xs font-bold text-[#ed5b00] hover:underline"
                >
                  View booking details
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Booking filters */}
        <section className="mt-6 overflow-hidden rounded-xl border border-[#dce3ed] bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-sm font-extrabold text-[#102338]">
                  Booking history
                </h2>
                <p className="mt-1 text-[10px] text-slate-500">
                  {filteredBookings.length} booking
                  {filteredBookings.length === 1 ? "" : "s"} found
                </p>
              </div>

              <div className="relative w-full lg:max-w-xs">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search booking, vehicle or package..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-[#102338] outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] font-bold transition ${activeFilter === filter
                    ? "border-[#102338] bg-[#102338] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                >
                  {filter}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] ${activeFilter === filter
                      ? "bg-white/15 text-white"
                      : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {counts[filter]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8">
              <LoaderCircle
                size={30}
                className="animate-spin text-[#ed5b00]"
              />
              <p className="text-xs font-semibold text-slate-500">
                Loading your bookings from MongoDB...
              </p>
            </div>
          ) : pageBookings.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileText size={25} />
              </div>
              <h3 className="mt-4 text-sm font-extrabold text-[#102338]">
                {bookings.length === 0
                  ? "You don't have any bookings yet"
                  : "No matching bookings"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                {bookings.length === 0
                  ? "Your service bookings will appear here after you submit a service request."
                  : "Try another search term or select a different booking status."}
              </p>

              {bookings.length === 0 ? (
                <button
                  type="button"
                  onClick={() => navigate("/customer/book-service")}
                  className="mt-4 rounded-lg bg-[#ed5b00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d94f00]"
                >
                  Book your first service
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setActiveFilter("All");
                  }}
                  className="mt-4 text-xs font-bold text-[#ed5b00] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#f7f9fc] text-[9px] font-extrabold uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3">Booking</th>
                      <th className="px-4 py-3">Vehicle</th>
                      <th className="px-4 py-3">Service packages</th>
                      <th className="px-4 py-3">Appointment</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {pageBookings.map((booking) => {
                      const services = getBookingPackages(booking);

                      return (
                        <tr
                          key={booking._id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-4">
                            <p className="text-xs font-extrabold text-[#102338]">
                              {booking.bookingId || booking._id}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              Created {formatDate(booking.createdAt)}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <p className="max-w-[180px] text-xs font-bold text-[#102338]">
                              {getVehicleName(booking.vehicle)}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold text-slate-500">
                              {booking.vehicle?.registrationNumber || "No registration"}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <div className="max-w-[230px] space-y-1.5">
                              {services.slice(0, 2).map((item, index) => (
                                <div key={`${item.sku || index}-${index}`}>
                                  <p className="text-[10px] font-bold text-[#102338]">
                                    {getPackageName(item)}
                                  </p>
                                  <p className="text-[9px] text-slate-500">
                                    {getCategoryName(item)}
                                  </p>
                                </div>
                              ))}
                              {services.length > 2 && (
                                <p className="text-[9px] font-bold text-[#ed5b00]">
                                  +{services.length - 2} more packages
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <p className="text-xs font-semibold text-[#102338]">
                              {formatDate(booking.appointmentDate)}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {booking.timeSlot || "Time not set"}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <p className="text-xs font-extrabold text-[#102338]">
                              {currency(booking.estimatedTotal)}
                            </p>
                            <p className="mt-1 text-[9px] text-slate-500">
                              {booking.paymentStatus || "Unpaid"}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge status={booking.status} />
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(booking)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-[#102338] transition hover:border-orange-300 hover:text-[#ed5b00]"
                            >
                              <Eye size={13} />
                              View details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile and tablet booking cards */}
              <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 lg:hidden">
                {pageBookings.map((booking) => {
                  const services = getBookingPackages(booking);

                  return (
                    <article
                      key={booking._id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Booking ID
                          </p>
                          <p className="mt-1 break-all text-xs font-extrabold text-[#102338]">
                            {booking.bookingId || booking._id}
                          </p>
                        </div>
                        <StatusBadge status={booking.status} />
                      </div>

                      <div className="mt-4 flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <CarFront size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#102338]">
                            {getVehicleName(booking.vehicle)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {booking.vehicle?.registrationNumber || "No registration number"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wide text-slate-500">
                          Service packages
                        </p>
                        <div className="space-y-2">
                          {services.map((item, index) => (
                            <div
                              key={`${item.sku || index}-${index}`}
                              className="flex items-start justify-between gap-3"
                            >
                              <div>
                                <p className="text-xs font-semibold text-[#102338]">
                                  {getPackageName(item)}
                                </p>
                                <p className="mt-0.5 text-[10px] text-slate-500">
                                  {getCategoryName(item)}
                                </p>
                              </div>
                              <p className="shrink-0 text-[10px] font-bold text-[#102338]">
                                {currency(item.laborCost)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-[10px] text-slate-500">Appointment</p>
                          <p className="mt-1 text-xs font-semibold text-[#102338]">
                            {formatDate(booking.appointmentDate)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-500">
                            {booking.timeSlot || "Time not set"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500">Estimated total</p>
                          <p className="mt-1 text-sm font-extrabold text-[#102338]">
                            {currency(booking.estimatedTotal)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-500">
                            {booking.paymentStatus || "Unpaid"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-bold text-[#102338] hover:border-orange-300 hover:text-[#ed5b00]"
                      >
                        <Eye size={14} />
                        View complete booking details
                      </button>
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              <footer className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] text-slate-500">
                  Showing{" "}
                  <strong className="text-[#102338]">
                    {(safePage - 1) * PAGE_SIZE + 1}
                  </strong>
                  {" - "}
                  <strong className="text-[#102338]">
                    {Math.min(safePage * PAGE_SIZE, filteredBookings.length)}
                  </strong>
                  {" of "}
                  <strong className="text-[#102338]">
                    {filteredBookings.length}
                  </strong>{" "}
                  bookings
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-[#102338] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                    Previous
                  </button>

                  <span className="px-2 text-[10px] font-bold text-slate-600">
                    {safePage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-[#102338] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={14} />
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* Account and booking summary */}
        {!loading && bookings.length > 0 && (
          <section className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            <article className="rounded-xl border border-[#dce3ed] bg-white p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-emerald-600" />
                <h3 className="text-xs font-extrabold text-[#102338]">
                  Booking account summary
                </h3>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                Your booking information is loaded using your authenticated
                customer account. Only your own booking records are returned
                by the customer booking endpoint.
              </p>
            </article>

            <article className="rounded-xl border border-[#dce3ed] bg-white p-4">
              <div className="flex items-center gap-2">
                <CreditCard size={17} className="text-[#ed5b00]" />
                <h3 className="text-xs font-extrabold text-[#102338]">
                  Total estimated booking value
                </h3>
              </div>
              <p className="mt-2 text-xl font-extrabold text-[#102338]">
                {currency(totalEstimatedValue)}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Combined estimated totals for all your bookings.
              </p>
            </article>
          </section>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-600" />
            Customer booking history
          </span>
          <span>AutoCare Fleet Management</span>
        </div>
      </div>

      {selectedBooking && (
        <BookingDetailsModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
}
