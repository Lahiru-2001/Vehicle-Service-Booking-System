
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Clock3,
  DollarSign,
  Gauge,
  LoaderCircle,
  RefreshCw,
  Settings2,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/client";

const getBookingsFromResponse = (response) => {
  const data = response?.data;

  if (Array.isArray(data?.bookings)) return data.bookings;
  if (Array.isArray(data?.data?.bookings)) return data.data.bookings;
  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const money = (value) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const shortMoney = (value) => {
  const amount = Number(value || 0);

  if (amount >= 1000000) {
    return `Rs. ${(amount / 1000000).toFixed(1)}M`;
  }

  if (amount >= 1000) {
    return `Rs. ${(amount / 1000).toFixed(1)}K`;
  }

  return `Rs. ${amount.toLocaleString("en-LK")}`;
};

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

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getCustomerName = (customer) => {
  if (!customer) return "Unknown customer";

  return (
    customer.fullName ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    customer.name ||
    "Unknown customer"
  );
};

const getVehicleName = (vehicle) => {
  if (!vehicle) return "Vehicle unavailable";

  return [
    vehicle.manufacturingYear,
    vehicle.make,
    vehicle.model,
  ]
    .filter(Boolean)
    .join(" ") || vehicle.registrationNumber || "Vehicle";
};

const getBookingPackages = (booking) => {
  if (!Array.isArray(booking?.services)) return [];

  return booking.services.map((service) => {
    const populatedPackage = service.servicePackage;

    return (
      service.packageName ||
      populatedPackage?.name ||
      "Service package"
    );
  });
};

const getBookingId = (booking) =>
  booking.bookingId ||
  booking._id?.slice(-8).toUpperCase() ||
  "N/A";

const getStatusClass = (status) => {
  const styles = {
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Confirmed: "bg-blue-50 text-blue-700 border-blue-200",
    "In Progress": "bg-orange-50 text-orange-700 border-orange-200",
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
    Rejected: "bg-red-50 text-red-700 border-red-200",
  };

  return styles[status] || "bg-slate-100 text-slate-600 border-slate-200";
};

const getPaymentClass = (status) => {
  if (status === "Paid") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "Refunded") {
    return "bg-purple-50 text-purple-700";
  }

  return "bg-amber-50 text-amber-700";
};

const getMonthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const getMonthLabel = (date) =>
  date.toLocaleDateString("en-US", { month: "short" });

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-sm font-extrabold text-[#10243b]">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "blue",
  trend,
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    green: "bg-emerald-50 text-emerald-600",
    purple: "bg-purple-50 text-purple-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>

        <div className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon size={18} />
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-[#10243b]">
        {value}
      </h3>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] text-slate-500">{subtitle}</p>

        {trend !== undefined && (
          <span className="text-[10px] font-bold text-slate-500">
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusClass(
        status
      )}`}
    >
      {status || "Unknown"}
    </span>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-[150px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 px-4 text-center">
      <Activity size={25} className="text-slate-300" />
      <p className="mt-2 text-xs text-slate-500">{message}</p>
    </div>
  );
}

function MonthlyBookingsChart({ data }) {
  const maxValue = Math.max(
    1,
    ...data.map((item) => item.bookings)
  );

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-700">
            Booking volume
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            Last six calendar months
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
          <span className="h-2 w-2 rounded-sm bg-orange-500" />
          Bookings
        </div>
      </div>

      <div className="flex h-[190px] items-end gap-2 sm:gap-4">
        {data.map((item) => {
          const height = Math.max(
            item.bookings > 0 ? 5 : 0,
            (item.bookings / maxValue) * 145
          );

          return (
            <div
              key={item.key}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              <span className="mb-2 text-[10px] font-bold text-slate-600">
                {item.bookings}
              </span>

              <div className="flex h-[145px] w-full items-end justify-center">
                <div
                  className="w-full max-w-[42px] rounded-t-md bg-orange-500 transition-all duration-300 hover:bg-orange-600"
                  style={{ height: `${height}px` }}
                  title={`${item.label}: ${item.bookings} bookings`}
                />
              </div>

              <span className="mt-2 text-[10px] font-medium text-slate-500">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BookingStatusChart({ statuses, total }) {
  const items = [
    {
      label: "Pending",
      count: statuses.pending,
      color: "bg-amber-400",
    },
    {
      label: "Confirmed",
      count: statuses.confirmed,
      color: "bg-blue-500",
    },
    {
      label: "In Progress",
      count: statuses.inProgress,
      color: "bg-orange-500",
    },
    {
      label: "Completed",
      count: statuses.completed,
      color: "bg-emerald-500",
    },
    {
      label: "Cancelled / Rejected",
      count: statuses.cancelled + statuses.rejected,
      color: "bg-slate-400",
    },
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const percentage =
          total > 0 ? (item.count / total) * 100 : 0;

        return (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />

                <span className="text-xs font-medium text-slate-600">
                  {item.label}
                </span>
              </div>

              <span className="text-xs font-bold text-[#10243b]">
                {item.count}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${item.color} transition-all`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TopServices({ services }) {
  if (!services.length) {
    return <EmptyState message="No service package bookings found." />;
  }

  const maxCount = Math.max(
    1,
    ...services.map((item) => item.count)
  );

  return (
    <div className="space-y-4">
      {services.slice(0, 5).map((service, index) => (
        <div key={service.name}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                {index + 1}
              </span>

              <span className="truncate text-xs font-semibold text-slate-700">
                {service.name}
              </span>
            </div>

            <span className="shrink-0 text-xs font-bold text-slate-600">
              {service.count}
            </span>
          </div>

          <div className="ml-8 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-orange-500"
              style={{
                width: `${(service.count / maxCount) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await api.get("/bookings/admin/all");

      const records = getBookingsFromResponse(response);

      setBookings(records);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to load workshop dashboard data.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const analytics = useMemo(() => {
    const now = new Date();

    const startToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const tomorrow = new Date(startToday);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const statuses = {
      pending: 0,
      confirmed: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0,
      rejected: 0,
    };

    let paidRevenue = 0;
    let estimatedBookingValue = 0;
    let unpaidValue = 0;

    const customers = new Set();
    const vehicles = new Set();
    const serviceCounts = new Map();

    bookings.forEach((booking) => {
      const status = booking.status;

      if (status === "Pending") statuses.pending += 1;
      if (status === "Confirmed") statuses.confirmed += 1;
      if (status === "In Progress") statuses.inProgress += 1;
      if (status === "Completed") statuses.completed += 1;
      if (status === "Cancelled") statuses.cancelled += 1;
      if (status === "Rejected") statuses.rejected += 1;

      const amount = Number(booking.estimatedTotal || 0);

      if (!["Cancelled", "Rejected"].includes(status)) {
        estimatedBookingValue += amount;
      }

      if (booking.paymentStatus === "Paid") {
        paidRevenue += amount;
      } else if (booking.paymentStatus === "Unpaid") {
        unpaidValue += amount;
      }

      const customerId =
        booking.customer?._id || booking.customer;

      const vehicleId =
        booking.vehicle?._id || booking.vehicle;

      if (customerId) customers.add(String(customerId));
      if (vehicleId) vehicles.add(String(vehicleId));

      getBookingPackages(booking).forEach((name) => {
        serviceCounts.set(
          name,
          (serviceCounts.get(name) || 0) + 1
        );
      });
    });

    const todayAppointments = bookings.filter((booking) => {
      const date = new Date(booking.appointmentDate);

      return (
        !Number.isNaN(date.getTime()) &&
        date >= startToday &&
        date < tomorrow &&
        !["Cancelled", "Rejected"].includes(booking.status)
      );
    });

    const upcomingAppointments = bookings
      .filter((booking) => {
        const date = new Date(booking.appointmentDate);

        return (
          !Number.isNaN(date.getTime()) &&
          date >= startToday &&
          ["Pending", "Confirmed"].includes(booking.status)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.appointmentDate) -
          new Date(b.appointmentDate)
      )
      .slice(0, 6);

    const recentBookings = [...bookings]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.appointmentDate) -
          new Date(a.createdAt || a.appointmentDate)
      )
      .slice(0, 7);
    const monthlyBookings = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - offset,
        1
      );

      const key = getMonthKey(date);

      monthlyBookings.push({
        key,
        label: getMonthLabel(date),
        bookings: 0,
      });
    }

    const monthIndex = new Map(
      monthlyBookings.map((item, index) => [item.key, index])
    );

    bookings.forEach((booking) => {
      const date = new Date(
        booking.createdAt || booking.appointmentDate
      );

      if (Number.isNaN(date.getTime())) return;

      const index = monthIndex.get(getMonthKey(date));

      if (index !== undefined) {
        monthlyBookings[index].bookings += 1;
      }
    });

    const topServices = [...serviceCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const completedBookings = statuses.completed;

    const completionRate =
      bookings.length > 0
        ? (completedBookings / bookings.length) * 100
        : 0;

    return {
      totalBookings: bookings.length,
      statuses,
      paidRevenue,
      estimatedBookingValue,
      unpaidValue,
      customersServed: customers.size,
      vehiclesServiced: vehicles.size,
      todayAppointments: todayAppointments.length,
      upcomingAppointments,
      recentBookings,
      monthlyBookings,
      topServices,
      completionRate,
    };
  }, [bookings]);

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#f1f4fa]">
        <div className="text-center">
          <LoaderCircle
            size={34}
            className="mx-auto animate-spin text-orange-500"
          />

          <p className="mt-3 text-sm font-semibold text-slate-600">
            Loading workshop analytics...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f4fa] px-3 py-4 sm:px-5 lg:px-6">
      {/* HEADER */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>


          <h1 className="mt-2 text-xl font-extrabold text-[#10243b]">
            Workshop Dashboard
          </h1>

          <p className="mt-1 text-xs text-slate-500">
            Monitor workshop operations, bookings, service activity and
            revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 sm:block">
            <CalendarDays
              size={14}
              className="mr-2 inline text-slate-400"
            />
            {new Date().toLocaleDateString("en-LK", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => navigate("/admin/bookings")}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f56b16] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#e85e0c]"
          >
            <CalendarDays size={14} />
            Manage Bookings
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
          <div className="flex items-center gap-2 text-xs text-red-700">
            <AlertCircle size={16} />
            {error}
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="text-xs font-bold text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}


      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Bookings"
          value={analytics.totalBookings.toLocaleString()}
          subtitle="All recorded bookings"
          icon={CalendarDays}
          tone="blue"
        />

        <StatCard
          title="Pending Approvals"
          value={analytics.statuses.pending.toLocaleString()}
          subtitle="Waiting for workshop review"
          icon={Clock3}
          tone="amber"
        />

        <StatCard
          title="Vehicles In Service"
          value={analytics.statuses.inProgress.toLocaleString()}
          subtitle="Currently being serviced"
          icon={Wrench}
          tone="orange"
        />

        <StatCard
          title="Completed Services"
          value={analytics.statuses.completed.toLocaleString()}
          subtitle="Completed booking records"
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      {/* FINANCIAL AND WORKSHOP SUMMARY */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Paid Revenue"
          value={shortMoney(analytics.paidRevenue)}
          subtitle="Bookings marked as Paid"
          icon={DollarSign}
          tone="green"
        />

        <StatCard
          title="Estimated Booking Value"
          value={shortMoney(analytics.estimatedBookingValue)}
          subtitle="Excludes cancelled and rejected"
          icon={TrendingUp}
          tone="purple"
        />

        <StatCard
          title="Unpaid Booking Value"
          value={shortMoney(analytics.unpaidValue)}
          subtitle="Bookings marked as Unpaid"
          icon={ArrowDownRight}
          tone="amber"
        />

        <StatCard
          title="Today's Appointments"
          value={analytics.todayAppointments.toLocaleString()}
          subtitle="Scheduled for today"
          icon={Clock3}
          tone="blue"
        />
      </div>

      {/* WORKSHOP ANALYTICS */}
      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <SectionHeading
            title="Booking Trends"
            subtitle="Monthly bookings based on booking creation date."
          />

          {analytics.totalBookings === 0 ? (
            <EmptyState message="Booking trends will appear when bookings are created." />
          ) : (
            <MonthlyBookingsChart data={analytics.monthlyBookings} />
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <SectionHeading
            title="Booking Status Overview"
            subtitle="Current distribution of all booking records."
          />

          {analytics.totalBookings === 0 ? (
            <EmptyState message="No booking status data available." />
          ) : (
            <>
              <div className="mb-5 flex items-end gap-2">
                <span className="text-3xl font-extrabold text-[#10243b]">
                  {analytics.totalBookings}
                </span>

                <span className="pb-1 text-xs text-slate-500">
                  Total bookings
                </span>
              </div>

              <BookingStatusChart
                statuses={analytics.statuses}
                total={analytics.totalBookings}
              />
            </>
          )}
        </section>
      </div>

      {/* SERVICE PERFORMANCE AND UPCOMING APPOINTMENTS */}
      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <SectionHeading
            title="Most Requested Services"
            subtitle="Popular packages from booking service selections."
            action={
              <button
                type="button"
                onClick={() => navigate("/admin/service-categories")}
                className="text-xs font-bold text-orange-600 hover:text-orange-700"
              >
                Manage Services
                <ArrowRight size={13} className="ml-1 inline" />
              </button>
            }
          />

          <TopServices services={analytics.topServices} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <SectionHeading
            title="Upcoming Appointments"
            subtitle="Pending and confirmed appointments from the database."
            action={
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                {analytics.upcomingAppointments.length} shown
              </span>
            }
          />

          {analytics.upcomingAppointments.length === 0 ? (
            <EmptyState message="There are no upcoming appointments." />
          ) : (
            <div className="space-y-3">
              {analytics.upcomingAppointments.map((booking) => (
                <div
                  key={booking._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 transition hover:border-orange-200 hover:bg-orange-50/30"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <CalendarDays size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#10243b]">
                        {getCustomerName(booking.customer)}
                      </p>

                      <p className="mt-1 truncate text-[10px] text-slate-500">
                        {getVehicleName(booking.vehicle)}
                      </p>

                      <p className="mt-1 truncate text-[10px] text-slate-500">
                        {getBookingPackages(booking).join(", ")}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-700">
                      {formatDate(booking.appointmentDate)}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-500">
                      {booking.timeSlot || formatTime(booking.appointmentDate)}
                    </p>

                    <div className="mt-1">
                      <StatusBadge status={booking.status} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* RECENT BOOKINGS */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <h2 className="text-sm font-extrabold text-[#10243b]">
              Recent Bookings
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Latest booking records submitted to the workshop.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/bookings")}
            className="text-xs font-bold text-orange-600 hover:text-orange-700"
          >
            View All Bookings
            <ArrowRight size={13} className="ml-1 inline" />
          </button>
        </div>

        {analytics.recentBookings.length === 0 ? (
          <div className="p-4">
            <EmptyState message="No bookings have been recorded yet." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-[10px] uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-bold">Booking ID</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Service</th>
                  <th className="px-4 py-3 font-bold">Vehicle</th>
                  <th className="px-4 py-3 font-bold">Appointment</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {analytics.recentBookings.map((booking) => (
                  <tr
                    key={booking._id}
                    className="text-xs transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#10243b]">
                      {getBookingId(booking)}
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-700">
                        {getCustomerName(booking.customer)}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {booking.customer?.phone || ""}
                      </p>
                    </td>

                    <td className="max-w-[190px] px-4 py-3">
                      <p className="truncate font-medium text-slate-700">
                        {getBookingPackages(booking).join(", ") ||
                          "Service package"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-700">
                        {getVehicleName(booking.vehicle)}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {booking.vehicle?.registrationNumber || ""}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-medium text-slate-700">
                        {formatDate(booking.appointmentDate)}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {booking.timeSlot || ""}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge status={booking.status} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#10243b]">
                      {money(booking.estimatedTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-[10px] text-slate-500">
            Showing {analytics.recentBookings.length} of{" "}
            {analytics.totalBookings} bookings
          </p>

          <button
            type="button"
            onClick={() => navigate("/admin/bookings")}
            className="text-xs font-bold text-orange-600 hover:text-orange-700"
          >
            Open booking management
            <ArrowRight size={13} className="ml-1 inline" />
          </button>
        </div>
      </section>

      {/* FOOTER SUMMARY */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Dashboard data loaded from booking records
        </span>

        <span>
          {analytics.customersServed} customers ·{" "}
          {analytics.vehiclesServiced} vehicles represented in bookings
        </span>
      </div>
    </div>
  );
}
