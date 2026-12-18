
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CalendarDays,
  CarFront,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Wrench,
  ClipboardList,
  AlertCircle,
} from "lucide-react";

import api from "../../api/client";

const TAX_RATE = 8;

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function getLocalDateString() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    fallback
  );
}

function normalizePackage(item) {
  return {
    ...item,
    id: String(item._id),
    name: item.name,
    categoryName:
      item.category?.name || "Service Package",
    description: item.description || "",
    laborCost: Number(item.baseLaborCost || 0),
    duration: Number(item.duration || 0),
    sku: item.sku || "",
  };
}

function normalizeVehicle(item) {
  return {
    ...item,
    id: String(item._id),
    displayName: [item.make, item.model]
      .filter(Boolean)
      .join(" "),
    registrationNumber:
      item.registrationNumber || "Registration unavailable",
    odometer: Number(item.currentOdometer ?? item.odometer ?? 0),
  };
}

export default function BookService() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [packages, setPackages] = useState([]);

  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedPackageIds, setSelectedPackageIds] = useState([]);

  const [appointmentDate, setAppointmentDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadBookingData() {
      setLoading(true);

      try {
        const [vehicleResponse, packageResponse] =
          await Promise.all([
            api.get("/customer/vehicles"),
            api.get("/services/packages"),
          ]);

        if (!mounted) return;

        const vehicleData =
          vehicleResponse.data?.vehicles ??
          vehicleResponse.data?.data?.vehicles ??
          [];

        const packageData =
          packageResponse.data?.data?.packages ??
          packageResponse.data?.packages ??
          [];

        const activeVehicles = vehicleData
          .filter((vehicle) => vehicle.status !== "Inactive")
          .map(normalizeVehicle);

        const activePackages = packageData
          .filter((item) => item.status === "Active")
          .map(normalizePackage);

        setVehicles(activeVehicles);
        setPackages(activePackages);

        if (activeVehicles.length > 0) {
          setSelectedVehicleId(activeVehicles[0].id);
        }

        if (activeVehicles.length === 0) {
          toast.error(
            "No registered vehicles found. Please add a vehicle in My Profile."
          );
        }

        if (activePackages.length === 0) {
          toast.error(
            "No active service packages are currently available."
          );
        }
      } catch (error) {
        if (mounted) {
          toast.error(
            getErrorMessage(
              error,
              "Unable to load your vehicles and service packages."
            )
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadBookingData();

    return () => {
      mounted = false;
    };
  }, []);

  const selectedVehicle = useMemo(
    () =>
      vehicles.find(
        (vehicle) => vehicle.id === selectedVehicleId
      ),
    [vehicles, selectedVehicleId]
  );

  const selectedPackages = useMemo(
    () =>
      packages.filter((item) =>
        selectedPackageIds.includes(item.id)
      ),
    [packages, selectedPackageIds]
  );

  const laborSubtotal = useMemo(
    () =>
      selectedPackages.reduce(
        (total, item) => total + item.laborCost,
        0
      ),
    [selectedPackages]
  );

  const taxAmount = Number(
    ((laborSubtotal * TAX_RATE) / 100).toFixed(2)
  );

  const estimatedTotal = Number(
    (laborSubtotal + taxAmount).toFixed(2)
  );

  const totalDuration = selectedPackages.reduce(
    (total, item) => total + item.duration,
    0
  );

  function togglePackage(packageId) {
    setSelectedPackageIds((previous) =>
      previous.includes(packageId)
        ? previous.filter((id) => id !== packageId)
        : [...previous, packageId]
    );
  }

  async function handleConfirmBooking(event) {
    event.preventDefault();

    if (!selectedVehicleId) {
      toast.error("Please select one of your registered vehicles.");
      return;
    }

    if (selectedPackageIds.length === 0) {
      toast.error("Please select at least one service package.");
      return;
    }

    if (!appointmentDate || !timeSlot) {
      toast.error("Please select your appointment date and time.");
      return;
    }

    if (appointmentDate < getLocalDateString()) {
      toast.error("Appointment date cannot be in the past.");
      return;
    }

    if (notes.trim().length > 1000) {
      toast.error("Notes cannot exceed 1000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        vehicleId: selectedVehicleId,
        serviceIds: selectedPackageIds,
        appointmentDate,
        timeSlot,
        notes: notes.trim(),
      };

      const response = await api.post("/bookings", payload);

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
          "Booking could not be completed."
        );
      }

      const booking =
        response.data?.data?.booking ??
        response.data?.booking;

      toast.success(
        response.data?.message ||
        "Your service booking was submitted successfully."
      );

      navigate("/customer/bookings", {
        state: {
          booking,
        },
      });
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Booking failed. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <LoaderCircle
            size={22}
            className="animate-spin text-[#ed5b00]"
          />
          Loading your booking information...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#f7f8fd] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <header className="mb-6 border-b border-slate-200 pb-5">
          <h1 className="text-2xl font-extrabold text-[#102338] sm:text-3xl">
            Book Your Vehicle Service
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Select your registered vehicle, choose the service
            packages you need, and request your preferred
            workshop appointment.
          </p>
        </header>

        {vehicles.length === 0 && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-bold">
                You need a registered vehicle before booking.
              </p>

              <p className="mt-1">
                Open My Profile and add your vehicle first.
              </p>
            </div>
          </div>
        )}

        {packages.length === 0 && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-bold">
                No active service packages found.
              </p>

              <p className="mt-1">
                Please contact the workshop administrator.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleConfirmBooking}>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
            {/* Main booking form */}
            <div className="space-y-6">
              {/* Vehicle selection */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eff4ff] text-[#416995]">
                    <CarFront size={22} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-[#102338]">
                      Your Vehicle
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Select the vehicle you want to service.
                    </p>
                  </div>
                </div>

                {vehicles.length > 0 ? (
                  <>
                    <label
                      htmlFor="vehicle"
                      className="mb-2 block text-xs font-bold text-slate-700"
                    >
                      Registered Vehicle
                    </label>

                    <select
                      id="vehicle"
                      value={selectedVehicleId}
                      onChange={(event) =>
                        setSelectedVehicleId(event.target.value)
                      }
                      required
                      className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    >
                      {vehicles.map((vehicle) => (
                        <option
                          key={vehicle.id}
                          value={vehicle.id}
                        >
                          {vehicle.displayName} —{" "}
                          {vehicle.registrationNumber}
                        </option>
                      ))}
                    </select>

                    {selectedVehicle && (
                      <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Vehicle
                          </p>

                          <p className="mt-1 text-xs font-bold text-[#102338]">
                            {selectedVehicle.displayName || selectedVehicle.model}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Registration
                          </p>

                          <p className="mt-1 text-xs font-bold text-[#102338]">
                            {selectedVehicle.registrationNumber}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Odometer
                          </p>

                          <p className="mt-1 text-xs font-bold text-[#102338]">
                            {selectedVehicle.odometer.toLocaleString()} km
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-slate-500">
                    No vehicles available.
                  </p>
                )}
              </section>

              {/* Service package selection */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-[#ed5b00]">
                    <Wrench size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-[#102338]">
                      Required Services
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Select one or more packages from the service catalog.
                    </p>
                  </div>
                </div>

                {packages.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {packages.map((servicePackage) => {
                      const selected =
                        selectedPackageIds.includes(
                          servicePackage.id
                        );

                      return (
                        <label
                          key={servicePackage.id}
                          className={`cursor-pointer rounded-xl border-2 p-4 transition ${selected
                            ? "border-[#ed5b00] bg-orange-50/50"
                            : "border-slate-200 bg-white hover:border-orange-200"
                            }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() =>
                                togglePackage(servicePackage.id)
                              }
                              className="mt-1 h-4 w-4 accent-[#ed5b00]"
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <h3 className="text-sm font-extrabold text-[#102338]">
                                  {servicePackage.name}
                                </h3>

                                {selected && (
                                  <CheckCircle2
                                    size={17}
                                    className="shrink-0 text-[#ed5b00]"
                                  />
                                )}
                              </div>

                              <p className="mt-1 text-xs text-slate-500">
                                {servicePackage.categoryName}
                              </p>

                              {servicePackage.description && (
                                <p className="mt-3 text-xs leading-5 text-slate-600">
                                  {servicePackage.description}
                                </p>
                              )}

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                  <Clock3 size={14} />
                                  {servicePackage.duration} minutes
                                </span>

                                <span className="text-sm font-extrabold text-[#ed5b00]">
                                  {formatCurrency(
                                    servicePackage.laborCost
                                  )}
                                </span>
                              </div>

                              <p className="mt-1 text-[10px] text-slate-400">
                                Labor cost from service package
                              </p>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                    Active packages will appear here when available.
                  </p>
                )}

                <div className="mt-5 border-t border-slate-200 pt-5">
                  <label
                    htmlFor="booking-notes"
                    className="mb-2 flex items-center gap-2 text-xs font-bold text-[#102338]"
                  >
                    <ClipboardList size={16} />
                    Additional Notes or Specific Symptoms
                  </label>

                  <textarea
                    id="booking-notes"
                    value={notes}
                    onChange={(event) =>
                      setNotes(event.target.value)
                    }
                    maxLength={1000}
                    rows={4}
                    placeholder="Describe any unusual sounds, warning lights, vehicle problems, or other instructions..."
                    className="w-full resize-y rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                  />

                  <p className="mt-1 text-right text-[10px] text-slate-400">
                    {notes.length}/1000 characters
                  </p>
                </div>
              </section>

              {/* Appointment selection */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eff4ff] text-[#416995]">
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-[#102338]">
                      Appointment Date & Time
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Select your preferred date and workshop time.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Appointment Date
                    </span>

                    <input
                      type="date"
                      min={getLocalDateString()}
                      value={appointmentDate}
                      onChange={(event) =>
                        setAppointmentDate(event.target.value)
                      }
                      required
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-700">
                      Preferred Time Slot
                    </span>

                    <select
                      value={timeSlot}
                      onChange={(event) =>
                        setTimeSlot(event.target.value)
                      }
                      required
                      className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    >
                      <option value="">Select time</option>
                      <option value="09:00 AM - 10:00 AM">
                        09:00 AM - 10:00 AM
                      </option>
                      <option value="10:30 AM - 11:30 AM">
                        10:30 AM - 11:30 AM
                      </option>
                      <option value="12:00 PM - 01:00 PM">
                        12:00 PM - 01:00 PM
                      </option>
                      <option value="02:00 PM - 03:00 PM">
                        02:00 PM - 03:00 PM
                      </option>
                      <option value="03:30 PM - 04:30 PM">
                        03:30 PM - 04:30 PM
                      </option>
                    </select>
                  </label>
                </div>

                <p className="mt-3 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                  This is your preferred appointment slot. The
                  workshop can confirm availability when reviewing
                  your booking.
                </p>
              </section>
            </div>

            {/* Booking price summary */}
            <aside className="self-start rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-5">
              <h2 className="text-base font-extrabold text-[#102338]">
                Booking Summary
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Your estimated service cost
              </p>

              <div className="mt-4 rounded-lg bg-[#eff4ff] p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Selected Vehicle
                </p>

                <p className="mt-1 text-xs font-bold text-[#102338]">
                  {selectedVehicle
                    ? selectedVehicle.displayName || selectedVehicle.model
                    : "No vehicle selected"}
                </p>

                {selectedVehicle && (
                  <p className="mt-1 text-[10px] text-slate-600">
                    {selectedVehicle.registrationNumber}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Selected packages
                  </span>

                  <span className="text-xs font-bold text-[#102338]">
                    {selectedPackages.length}
                  </span>
                </div>

                {selectedPackages.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3"
                  >
                    <span className="text-xs leading-5 text-slate-600">
                      {item.name}
                    </span>

                    <span className="shrink-0 text-xs font-semibold text-[#102338]">
                      {formatCurrency(item.laborCost)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
                <div className="flex justify-between gap-3 text-xs text-slate-600">
                  <span>Labor Subtotal</span>
                  <span className="font-semibold">
                    {formatCurrency(laborSubtotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-xs text-slate-600">
                  <span>Applicable Tax (8%)</span>
                  <span className="font-semibold">
                    {formatCurrency(taxAmount)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-extrabold text-[#102338]">
                      Estimated Total
                    </span>

                    <span className="text-lg font-extrabold text-[#ed5b00]">
                      {formatCurrency(estimatedTotal)}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <p>
                    Estimated service duration:{" "}
                    <strong>{totalDuration} minutes</strong>
                  </p>

                  <p className="mt-2 text-[10px] leading-4 text-slate-500">
                    Final charges may be adjusted if the workshop
                    identifies additional work. Parts costs are
                    not included in this labor-only estimate.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  loading ||
                  vehicles.length === 0 ||
                  packages.length === 0
                }
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ed5b00] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#d65000] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Saving Booking...
                  </>
                ) : (
                  "Confirm & Proceed to Booking"
                )}
              </button>

              <p className="mt-3 text-center text-[10px] leading-4 text-slate-500">
                Your booking will be saved to your account
                after confirmation.
              </p>
            </aside>
          </div>
        </form>
      </div>
    </div>
  );
}
