
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  X,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../api/client";

import {
  getCustomerName,
} from "../../data/customerData";

import CustomerStats from "../../components/admin/customers/CustomerStats";
import CustomerList from "../../components/admin/customers/CustomerList";
import CustomerInspector from "../../components/admin/customers/CustomerInspector";
import CustomerModal from "../../components/admin/customers/CustomerModal";
import VehicleModal from "../../components/admin/customers/VehicleModal";
import CustomerBookingModal from "../../components/admin/customers/CustomerBookingModal";

const getArrayFromResponse = (response) => {
  const data = response?.data;

  const possibleArrays = [
    data?.data?.customers,
    data?.customers,
    data?.data,
  ];

  return possibleArrays.find(Array.isArray) || [];
};

const normalizeVehicle = (vehicle = {}) => ({
  ...vehicle,
  id: String(vehicle._id || vehicle.id || ""),
  make: vehicle.make || "",
  model: vehicle.model || "",
  year: vehicle.manufacturingYear || vehicle.year || "",
  plate: vehicle.registrationNumber || vehicle.plate || "",
  vin: vehicle.vin || "",
  mileage:
    vehicle.currentOdometer !== undefined &&
      vehicle.currentOdometer !== null
      ? `${vehicle.currentOdometer} km`
      : vehicle.mileage || "N/A",
  status: vehicle.status || "Active",
});

const normalizeCustomer = (item = {}) => {
  const firstName =
    item.firstName ||
    item.fullName?.trim().split(/\s+/)[0] ||
    "";

  const lastName =
    item.lastName ||
    item.fullName?.trim().split(/\s+/).slice(1).join(" ") ||
    "";

  const vehicles = Array.isArray(item.vehicles)
    ? item.vehicles.map(normalizeVehicle)
    : [];

  return {
    ...item,
    id: String(item._id || item.id || ""),
    firstName,
    lastName,
    fullName:
      item.fullName ||
      [firstName, lastName].filter(Boolean).join(" ") ||
      item.name ||
      "Customer",
    email: item.email || "",
    phone: item.phone || "",
    location:
      item.residentialAddress ||
      item.address ||
      item.location ||
      "",
    customerType:
      item.customerType ||
      item.type ||
      "Individual",
    tier:
      item.tier ||
      item.loyaltyTier ||
      "Standard",
    points: Number(item.points || item.loyaltyPoints || 0),
    memberSince: item.memberSince || item.createdAt || "",
    verified: Boolean(item.verified),
    vehicles,
    activeVehicles: vehicles.length,
    totalVisits: Number(item.totalVisits || 0),
    lifetimeSpend: Number(item.lifetimeSpend || 0),
    overdueInvoices: Number(item.overdueInvoices || 0),
    recentServices: Array.isArray(item.recentServices)
      ? item.recentServices
      : [],
  };
};

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message ||
  error.message ||
  fallback;

export default function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [activeCustomer, setActiveCustomer] = useState(null);

  const pageSize = 5;

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const response = await api.get("/customers");
      const rawCustomers = getArrayFromResponse(response);

      const normalized = rawCustomers
        .map(normalizeCustomer)
        .filter((customer) => customer.id);

      setCustomers(normalized);

      setSelectedCustomerId((current) => {
        if (
          current &&
          normalized.some((customer) => customer.id === current)
        ) {
          return current;
        }

        return normalized[0]?.id || null;
      });

      setSelectedIds((current) =>
        current.filter((id) =>
          normalized.some((customer) => customer.id === id)
        )
      );
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Unable to load customers from the database."
      );

      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const selectedCustomer = useMemo(
    () =>
      customers.find(
        (customer) => customer.id === selectedCustomerId
      ) || null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    let result = [...customers];

    if (filter !== "all") {
      result = result.filter(
        (customer) =>
          customer.tier?.toLowerCase() === filter.toLowerCase() ||
          customer.customerType?.toLowerCase() === filter.toLowerCase()
      );
    }

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter((customer) => {
        const vehicleMatch = customer.vehicles.some((vehicle) => {
          const vehicleText = [
            vehicle.make,
            vehicle.model,
            vehicle.plate,
            vehicle.vin,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return vehicleText.includes(query);
        });

        return (
          getCustomerName(customer).toLowerCase().includes(query) ||
          customer.email.toLowerCase().includes(query) ||
          customer.phone.toLowerCase().includes(query) ||
          customer.id.toLowerCase().includes(query) ||
          String(customer.customerId || "").toLowerCase().includes(query) ||
          vehicleMatch
        );
      });
    }

    return result;
  }, [customers, filter, search]);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / pageSize)
  );

  const visibleCustomers = filteredCustomers.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const selectCustomer = (customer) => {
    setSelectedCustomerId(customer.id);
  };

  const toggleCustomer = (id) => {
    setSelectedIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = visibleCustomers.map((customer) => customer.id);

    const allSelected = visibleIds.every((id) =>
      selectedIds.includes(id)
    );

    setSelectedIds((previous) =>
      allSelected
        ? previous.filter((id) => !visibleIds.includes(id))
        : [...new Set([...previous, ...visibleIds])]
    );
  };

  const openCreateCustomer = () => {
    setEditingCustomer(null);
    setShowCustomerModal(true);
  };

  const openEditCustomer = (customer) => {
    const target = customer || selectedCustomer;

    if (!target) return;

    setEditingCustomer(target);
    setShowCustomerModal(true);
  };

  const openAddVehicle = (customer) => {
    const target = customer || selectedCustomer;

    if (!target) {
      toast.error("Please select a customer first.");
      return;
    }

    setActiveCustomer(target);
    setShowVehicleModal(true);
  };

  const openCreateBooking = (customer) => {
    const target = customer || selectedCustomer;

    if (!target) {
      toast.error("Please select a customer first.");
      return;
    }

    if (!target.vehicles?.length) {
      toast.error("Add a vehicle before creating a booking.");
      return;
    }

    setActiveCustomer(target);
    setShowBookingModal(true);
  };

  const handleSaveCustomer = async (formData) => {
    const payload = {
      firstName: String(formData.firstName || "").trim(),
      lastName: String(formData.lastName || "").trim(),
      email: String(formData.email || "").trim().toLowerCase(),
      phone: String(formData.phone || "").trim(),
    };

    if (
      !payload.firstName ||
      !payload.lastName ||
      !payload.email ||
      !payload.phone
    ) {
      throw new Error("Please complete all required customer details.");
    }

    setActionLoading(true);

    try {
      let response;

      if (editingCustomer) {
        response = await api.patch(
          `/customers/${editingCustomer.id}`,
          payload
        );

        toast.success("Customer updated successfully.");
      } else {
        response = await api.post("/customers", payload);

        toast.success("Customer created successfully.");
      }

      const saved =
        response.data?.data?.customer ||
        response.data?.customer ||
        response.data?.data;

      if (saved?._id || saved?.id) {
        const normalized = normalizeCustomer(saved);

        setCustomers((previous) => {
          if (editingCustomer) {
            return previous.map((item) =>
              item.id === editingCustomer.id
                ? {
                  ...item,
                  ...normalized,
                  vehicles: item.vehicles,
                }
                : item
            );
          }

          return [normalized, ...previous];
        });

        setSelectedCustomerId(normalized.id);
      }

      setShowCustomerModal(false);
      setEditingCustomer(null);

      await loadCustomers();
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Unable to save customer.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddVehicle = async (vehicle) => {
    if (!activeCustomer) {
      throw new Error("Please select a customer first.");
    }

    const payload = {
      registrationNumber: String(
        vehicle.registrationNumber || vehicle.plate || ""
      )
        .trim()
        .toUpperCase(),
      model: String(vehicle.model || "").trim(),
    };

    if (!payload.registrationNumber || !payload.model) {
      throw new Error(
        "Vehicle model and registration number are required."
      );
    }

    setActionLoading(true);

    try {
      await api.post(
        `/customers/${activeCustomer.id}/vehicles`,
        payload
      );

      toast.success("Vehicle added successfully.");

      setShowVehicleModal(false);
      await loadCustomers();
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Unable to add vehicle.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateBooking = async (bookingForm) => {
    if (!activeCustomer) {
      throw new Error("Please select a customer first.");
    }
    const payload = {
      customerId: activeCustomer.id,
      vehicleId: bookingForm.vehicleId,
      servicePackage: bookingForm.servicePackage,
      appointmentDate: bookingForm.serviceDate,
      timeSlot: bookingForm.serviceTime,
      notes: bookingForm.notes || "",
    };

    setActionLoading(true);

    try {
      await api.post("/bookings/admin", payload);

      toast.success("Service booking created successfully.");

      setShowBookingModal(false);
      await loadCustomers();
    } catch (error) {
      throw new Error(
        getErrorMessage(error, "Unable to create service booking.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendReminder = async (customer) => {
    if (!customer) return;

    toast("SMS reminder service is not connected yet.", {
      icon: "ℹ️",
    });
  };

  const handleViewDossier = (customer) => {
    if (!customer) return;


    navigate("/admin/bookings", {
      state: {
        customerId: customer.id,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#f1f4fa] px-3 py-4 sm:px-5 lg:px-6">
      {/* PAGE HEADER */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>


          <h1 className="mt-2 text-xl font-extrabold text-[#10243b]">
            Customer Management
          </h1>

          <p className="mt-1 text-xs text-slate-500">
            Manage customer accounts, registered vehicles and service
            relationships.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadCustomers}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateCustomer}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f56b16] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#e85e0c]"
          >
            <Plus size={15} />
            Add Customer
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <CustomerStats customers={customers} />

      {/* SEARCH AND FILTER */}
      <div className="mb-3 mt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#10243b]">
            Customer Directory
          </h2>

          <p className="mt-1 text-[10px] text-slate-500">
            {filteredCustomers.length.toLocaleString()} matching customer
            {filteredCustomers.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-[190px] flex-1 sm:w-[250px] sm:flex-none">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, phone, vehicle..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-orange-400"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-orange-400"
          >
            <option value="all">All Customers</option>
            <option value="individual">Individual</option>
            <option value="enterprise">Enterprise</option>
            <option value="vip">VIP</option>
            <option value="platinum">Platinum</option>
            <option value="gold">Gold</option>
            <option value="standard">Standard</option>
          </select>
        </div>
      </div>

      {/* ERROR */}
      {loadError && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
          <div className="flex items-center gap-2 text-xs text-red-700">
            <AlertCircle size={16} />
            {loadError}
          </div>

          <button
            type="button"
            onClick={loadCustomers}
            className="text-xs font-bold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.95fr)]">
        {/* CUSTOMER LIST */}
        <div className="min-w-0">
          {loading ? (
            <div className="flex min-h-[400px] items-center justify-center rounded-xl border border-slate-200 bg-white">
              <div className="text-center">
                <LoaderCircle
                  size={28}
                  className="mx-auto animate-spin text-orange-500"
                />

                <p className="mt-3 text-xs font-semibold text-slate-600">
                  Loading customer records...
                </p>
              </div>
            </div>
          ) : customers.length === 0 ? (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center">
              <Users size={35} className="text-slate-300" />

              <h3 className="mt-3 text-sm font-bold text-slate-700">
                No customers found
              </h3>

              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Customer records from your database will appear here.
              </p>

              <button
                type="button"
                onClick={openCreateCustomer}
                className="mt-4 rounded-lg bg-[#f56b16] px-4 py-2 text-xs font-bold text-white"
              >
                Add Customer
              </button>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center">
              <Search size={30} className="text-slate-300" />

              <p className="mt-3 text-sm font-bold text-slate-700">
                No matching customers
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="mt-2 text-xs font-bold text-orange-600"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <CustomerList
              customers={visibleCustomers}
              selectedCustomerId={selectedCustomerId}
              selectedIds={selectedIds}
              onSelect={selectCustomer}
              onToggle={toggleCustomer}
              onToggleAll={toggleAllVisible}
              page={page}
              pageSize={pageSize}
              total={filteredCustomers.length}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>

        {/* CUSTOMER INSPECTOR */}
        <div className="min-w-0">
          <CustomerInspector
            customer={selectedCustomer}
            onClose={() => setSelectedCustomerId(null)}
            onEdit={openEditCustomer}
            onAddVehicle={openAddVehicle}
            onCreateBooking={openCreateBooking}
            onSendReminder={handleSendReminder}
            onViewDossier={handleViewDossier}
          />
        </div>
      </div>

      {/* CUSTOMER MODAL */}
      <CustomerModal
        isOpen={showCustomerModal}
        onClose={() => {
          setShowCustomerModal(false);
          setEditingCustomer(null);
        }}
        customer={editingCustomer}
        onSave={handleSaveCustomer}
      />

      {/* VEHICLE MODAL */}
      <VehicleModal
        isOpen={showVehicleModal}
        onClose={() => setShowVehicleModal(false)}
        customer={activeCustomer}
        onSave={handleAddVehicle}
      />

      {/* BOOKING MODAL */}
      <CustomerBookingModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        customer={activeCustomer}
        onSave={handleCreateBooking}
      />

      {/* ACTION INDICATOR */}
      {actionLoading && (
        <div className="fixed bottom-5 right-5 z-[200] flex items-center gap-2 rounded-lg bg-[#10243b] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <LoaderCircle size={15} className="animate-spin" />
          Processing request...
        </div>
      )}
    </div>
  );
}
