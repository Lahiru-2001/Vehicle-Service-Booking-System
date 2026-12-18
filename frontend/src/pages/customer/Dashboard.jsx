
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Download,
  LoaderCircle,
  RefreshCw,
  Search,
  Wrench,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../api/client";

import StatCard from "../../components/customer/StatCard";
import UpcomingAppointment from "../../components/customer/UpcomingAppointment";
import MyVehicles from "../../components/customer/MyVehicles";
import RecentBookings from "../../components/customer/RecentBookings";


const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleDateString("en-LK", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getBookingId = (booking) =>
  booking.bookingId || booking._id || "N/A";

const getVehicleName = (vehicle) => {
  if (!vehicle) return "Vehicle unavailable";

  return [vehicle.make, vehicle.model]
    .filter(Boolean)
    .join(" ") || "Vehicle";
};

const getServiceNames = (booking) => {
  if (!Array.isArray(booking.services)) return "Service booking";

  return booking.services
    .map(
      (service) =>
        service.packageName ||
        service.servicePackage?.name ||
        "Service package"
    )
    .join(", ");
};

const getProgressStep = (status) => {
  const steps = {
    Pending: 1,
    Confirmed: 2,
    "In Progress": 3,
    Completed: 4,
  };

  return steps[status] || 1;
};

const ACTIVE_STATUSES = ["Pending", "Confirmed", "In Progress"];

const isUpcoming = (booking) => {
  if (!ACTIVE_STATUSES.includes(booking.status)) return false;
  if (!booking.appointmentDate) return false;

  const appointmentDate = new Date(booking.appointmentDate);

  if (Number.isNaN(appointmentDate.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  appointmentDate.setHours(0, 0, 0, 0);

  return appointmentDate >= today;
};

const normalizeBooking = (booking) => {
  const vehicle = booking.vehicle || {};
  const services = Array.isArray(booking.services)
    ? booking.services
    : [];

  const serviceNames = getServiceNames(booking);

  const displayStatus =
    booking.status === "Confirmed"
      ? "Approved"
      : booking.status;

  return {
    id: getBookingId(booking),
    service: serviceNames,
    vehicle: getVehicleName(vehicle),
    registrationNumber: vehicle.registrationNumber || "",
    date: formatDate(booking.appointmentDate),
    time: booking.timeSlot || "Time unavailable",
    status: displayStatus,
    amount: Number(booking.estimatedTotal || 0),
    createdAt: booking.createdAt,
    originalBooking: booking,
  };
};

const normalizeVehicle = (vehicle, bookings) => {
  const hasActiveBooking = bookings.some(
    (booking) =>
      String(booking.vehicle?._id || booking.vehicle) ===
      String(vehicle._id) &&
      ACTIVE_STATUSES.includes(booking.status)
  );

  return {
    id: vehicle._id,
    make: vehicle.make || "CAR",
    model: [
      vehicle.manufacturingYear,
      vehicle.make,
      vehicle.model,
    ]
      .filter(Boolean)
      .join(" "),
    registrationNumber: vehicle.registrationNumber || "Not provided",
    statusType: hasActiveBooking ? "service" : "active",
    status: hasActiveBooking
      ? "Service Scheduled / In Progress"
      : vehicle.status || "Active",
    currentOdometer: vehicle.currentOdometer,
    fuelType: vehicle.fuelType,
  };
};

const normalizeAppointment = (booking) => {
  if (!booking) return null;

  const vehicle = booking.vehicle || {};
  const services = booking.services || [];
  const firstService = services[0] || {};
  const packageDetails = firstService.servicePackage || {};

  return {
    id: getBookingId(booking),
    packageName: getServiceNames(booking),
    description:
      packageDetails.description ||
      `${services.length} selected service package${services.length === 1 ? "" : "s"
      }`,
    amount: Number(booking.estimatedTotal || 0),
    vehicle: getVehicleName(vehicle),
    registrationNumber: vehicle.registrationNumber || "Not provided",
    date: formatDate(booking.appointmentDate),
    time: booking.timeSlot || "Time unavailable",
    technician: "Not assigned",
    currentStep: getProgressStep(booking.status),
    status: booking.status,
    originalBooking: booking,
  };
};

function NoUpcomingAppointment({ onBookService }) {
  return (
    <section className="flex min-h-[260px] flex-col items-center justify-center rounded-[14px] border border-[#d9dde5] bg-white p-6 text-center shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef3ff] text-[#456b98]">
        <CalendarDays size={23} />
      </div>

      <h2 className="mt-3 text-sm font-extrabold text-[#102338]">
        No Upcoming Appointment
      </h2>

      <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">
        Your upcoming service appointments will appear here after you make
        a booking.
      </p>

      <button
        type="button"
        onClick={onBookService}
        className="mt-4 rounded-lg bg-[#ed5b00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d94f00]"
      >
        Book a Service
      </button>
    </section>
  );
}

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setApiError("");

    try {
      const results = await Promise.allSettled([
        api.get("/customer/profile"),
        api.get("/customer/vehicles"),
        api.get("/bookings/my-bookings"),
      ]);

      const [profileResult, vehiclesResult, bookingsResult] = results;

      const errors = [];

      // Customer profile
      if (profileResult.status === "fulfilled") {
        setCustomer(profileResult.value.data?.profile || null);
      } else {
        setCustomer(null);
        errors.push("Customer profile");
        console.error("Profile API error:", profileResult.reason);
      }

      // Customer vehicles
      if (vehiclesResult.status === "fulfilled") {
        const vehicleData =
          vehiclesResult.value.data?.vehicles || [];

        setVehicles(Array.isArray(vehicleData) ? vehicleData : []);
      } else {
        setVehicles([]);
        errors.push("Vehicle details");
        console.error("Vehicles API error:", vehiclesResult.reason);
      }

      // Customer bookings
      if (bookingsResult.status === "fulfilled") {
        const bookingData =
          bookingsResult.value.data?.data?.bookings ||
          bookingsResult.value.data?.bookings ||
          [];

        setBookings(Array.isArray(bookingData) ? bookingData : []);
      } else {
        setBookings([]);
        errors.push("Booking history");
        console.error("Bookings API error:", bookingsResult.reason);
      }

      if (errors.length > 0) {
        const message = `Unable to load ${errors.join(", ")}.`;

        setApiError(message);

        if (isRefresh) toast.error(message);
      } else if (isRefresh) {
        toast.success("Dashboard refreshed successfully.");
      }
    } catch (error) {
      console.error("Dashboard API error:", error);

      setApiError(
        error.response?.data?.message ||
        "Unable to load dashboard information."
      );

      toast.error("Unable to load dashboard information.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const totalBookings = bookings.length;

    const pendingBookings = bookings.filter(
      (booking) => booking.status === "Pending"
    ).length;

    const approvedBookings = bookings.filter(
      (booking) =>
        booking.status === "Confirmed" ||
        booking.status === "In Progress"
    ).length;

    const completedBookings = bookings.filter(
      (booking) => booking.status === "Completed"
    ).length;

    return [
      {
        title: "Total Bookings",
        value: totalBookings,
        icon: "calendar",
        color: "blue",
        note: "All service bookings",
      },
      {
        title: "Pending Approvals",
        value: pendingBookings,
        icon: "clock",
        color: "amber",
        note: "Awaiting workshop review",
      },
      {
        title: "Approved / In Progress",
        value: approvedBookings,
        icon: "wrench",
        color: "blue",
        note: "Confirmed or being serviced",
      },
      {
        title: "Completed Services",
        value: completedBookings,
        icon: "shield",
        color: "green",
        note: "Successfully completed",
      },
    ];
  }, [bookings]);

  const upcomingAppointment = useMemo(() => {
    const nextBooking = [...bookings]
      .filter(isUpcoming)
      .sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime()
      )[0];

    return normalizeAppointment(nextBooking);
  }, [bookings]);


  const recentBookings = useMemo(() => {
    return [...bookings]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.appointmentDate).getTime() -
          new Date(a.createdAt || a.appointmentDate).getTime()
      )
      .map(normalizeBooking);
  }, [bookings]);

  const normalizedVehicles = useMemo(() => {
    return vehicles.map((vehicle) =>
      normalizeVehicle(vehicle, bookings)
    );
  }, [vehicles, bookings]);

  const handleBookService = () => {
    navigate("/customer/book-service");
  };

  const downloadBookingHistory = () => {
    if (bookings.length === 0) {
      toast.error("You do not have any booking records to download.");
      return;
    }

    const headers = [
      "Booking ID",
      "Service",
      "Vehicle",
      "Registration Number",
      "Appointment Date",
      "Time Slot",
      "Status",
      "Payment Status",
      "Estimated Total",
    ];

    const rows = recentBookings.map((booking) => {
      const original = booking.originalBooking;

      return [
        booking.id,
        booking.service,
        booking.vehicle,
        booking.registrationNumber,
        booking.date,
        booking.time,
        original.status || "",
        original.paymentStatus || "",
        original.estimatedTotal || 0,
      ];
    });

    const escapeCsv = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "customer-booking-history.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);

    toast.success("Booking history downloaded.");
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={35}
          className="animate-spin text-[#ed5b00]"
        />

        <p className="text-sm font-semibold text-[#20334a]">
          Loading customer dashboard...
        </p>

        <p className="text-xs text-slate-500">
          Fetching your bookings and vehicle details.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1700px] px-4 py-5 sm:px-6 lg:px-[26px]">
      {/* WELCOME SECTION */}
      <section className="flex flex-col justify-between gap-5 rounded-[14px] border border-[#d9dde5] bg-white p-5 shadow-sm xl:flex-row xl:items-center sm:p-6">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#e8f0ff] px-2.5 py-1 text-[10px] font-semibold text-[#416995]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff681c]" />
            Automotive Service Portal
          </div>

          <h1 className="text-[25px] font-extrabold leading-tight tracking-tight text-[#102338] sm:text-[28px]">
            Welcome back,{" "}
            {customer?.firstName || customer?.fullName || "Customer"} 👋
          </h1>

          <p className="mt-2 max-w-[580px] text-xs leading-6 text-[#555a62]">
            Manage your vehicles, track your service bookings, view upcoming
            appointments, and keep your vehicle maintenance organized.
          </p>

          {customer?.customerId && (
            <p className="mt-1 break-all text-[9px] font-semibold text-slate-500">
              Customer ID: {customer.customerId}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadBookingHistory}
            className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-[#cbd1dc] bg-white px-3 py-2 text-[11px] font-semibold text-[#20334a] hover:bg-slate-50"
          >
            <Download size={15} />
            Download Booking History
          </button>

          <button
            type="button"
            onClick={handleBookService}
            className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg bg-[#ed5b00] px-3.5 py-2 text-[11px] font-bold text-white hover:bg-[#d94f00]"
          >
            <Wrench size={15} />
            Book New Service
          </button>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => loadDashboard(true)}
            className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg border border-[#cbd1dc] bg-white px-3 py-2 text-[11px] font-semibold text-[#20334a] hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {apiError && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <CircleAlert size={16} className="mt-0.5 shrink-0" />

          <div>
            <p className="font-bold">
              Some dashboard information could not be loaded.
            </p>
            <p>{apiError}</p>
          </div>
        </div>
      )}

      {/* STATISTICS CARDS */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} stat={stat} />
        ))}
      </section>

      {/* UPCOMING APPOINTMENT AND VEHICLES */}
      <section className="mt-6 grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[1.45fr_1fr]">
        {upcomingAppointment ? (
          <UpcomingAppointment appointment={upcomingAppointment} />
        ) : (
          <NoUpcomingAppointment onBookService={handleBookService} />
        )}

        <MyVehicles vehicles={normalizedVehicles} />
      </section>

      {/* RECENT BOOKINGS */}
      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#102338]">
              Recent Bookings
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              Your latest bookings from the database.
            </p>
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search bookings..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-[#ed5b00]"
            />
          </div>
        </div>

        <RecentBookings
          bookings={recentBookings}
          searchTerm={searchTerm}
        />
      </section>

      {/* FOOTER */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#717784]">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-emerald-600" />
          Customer portal ready
        </span>

        <span>
          {customer?.fullName || "Customer"} · AutoCare Service Management
        </span>
      </div>
    </div>
  );
}
