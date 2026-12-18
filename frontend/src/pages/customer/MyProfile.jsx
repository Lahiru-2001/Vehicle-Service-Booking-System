
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  CarFront,
  Pencil,
  Plus,
  Save,
  X,
  LoaderCircle,
  Gauge,
  CalendarDays,
  Fuel,
  Wrench,
  RefreshCw,
} from "lucide-react";

import api from "../../api/client";

const profileDefaults = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  residentialAddress: "",
  drivingLicenseNumber: "",
  customerId: "",
  createdAt: "",
};

const vehicleDefaults = {
  registrationNumber: "",
  make: "",
  model: "",
  manufacturingYear: "",
  vin: "",
  currentOdometer: "",
  drivetrain: "",
  fuelType: "",
  primaryDriver: "",
  serviceNotes: "",
  insuranceProvider: "",
  insuranceRoadsideContact: "",
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

const labelClass =
  "block text-xs font-semibold text-slate-700";

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = true,
  readOnly = false,
  min,
  max,
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>

      <input
        className={`${inputClass} ${readOnly ? "cursor-not-allowed bg-slate-100" : ""
          }`}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        readOnly={readOnly}
        min={min}
        max={max}
      />
    </label>
  );
}

function SectionHeader({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
        <Icon size={20} />
      </div>

      <div>
        <h2 className="text-base font-bold text-[#102338]">
          {title}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 bg-[#102338] px-5 py-4 text-white sm:px-6">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="mt-1 text-xs text-slate-300">
              {subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto p-5 sm:p-6">
          {children}
        </div>
      </section>
    </div>
  );
}

function VehicleForm({
  initialData,
  saving,
  editing,
  onCancel,
  onSave,
}) {
  const [form, setForm] = useState(() => ({
    ...vehicleDefaults,
    ...initialData,
    manufacturingYear: String(
      initialData?.manufacturingYear ?? "",
    ),
    currentOdometer: String(
      initialData?.currentOdometer ?? "",
    ),
  }));

  const update = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();

    const missing = Object.entries(form).find(
      ([, value]) => String(value ?? "").trim() === "",
    );

    if (missing) {
      toast.error("Please complete all vehicle fields.");
      return;
    }

    const year = Number(form.manufacturingYear);
    const odometer = Number(form.currentOdometer);

    if (
      !Number.isInteger(year) ||
      year < 1900 ||
      year > 2100
    ) {
      toast.error("Please enter a valid manufacturing year.");
      return;
    }

    if (!Number.isFinite(odometer) || odometer < 0) {
      toast.error("Please enter a valid odometer reading.");
      return;
    }

    onSave(form);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Registration Number / License Plate"
          name="registrationNumber"
          value={form.registrationNumber}
          onChange={update}
          placeholder="WP ABC-1234"
        />

        <Field
          label="Vehicle Make"
          name="make"
          value={form.make}
          onChange={update}
          placeholder="e.g. Toyota"
        />

        <Field
          label="Model & Trim"
          name="model"
          value={form.model}
          onChange={update}
          placeholder="e.g. Corolla 1.6"
        />

        <Field
          label="Manufacturing Year"
          name="manufacturingYear"
          value={form.manufacturingYear}
          onChange={update}
          type="number"
          min="1900"
          max="2100"
          placeholder="2022"
        />

        <Field
          label="Vehicle Identification Number (VIN)"
          name="vin"
          value={form.vin}
          onChange={update}
          placeholder="Enter VIN"
        />

        <Field
          label="Current Odometer (km)"
          name="currentOdometer"
          value={form.currentOdometer}
          onChange={update}
          type="number"
          min="0"
          placeholder="e.g. 45000"
        />

        <Field
          label="Drivetrain"
          name="drivetrain"
          value={form.drivetrain}
          onChange={update}
          placeholder="e.g. FWD, AWD, 4WD"
        />

        <Field
          label="Fuel Type"
          name="fuelType"
          value={form.fuelType}
          onChange={update}
          placeholder="Petrol, Diesel, Hybrid..."
        />

        <Field
          label="Primary Driver"
          name="primaryDriver"
          value={form.primaryDriver}
          onChange={update}
        />

        <Field
          label="Insurance Provider"
          name="insuranceProvider"
          value={form.insuranceProvider}
          onChange={update}
        />

        <Field
          label="Insurance / Roadside Contact"
          name="insuranceRoadsideContact"
          value={form.insuranceRoadsideContact}
          onChange={update}
        />

        <label className="block sm:col-span-2">
          <span className={labelClass}>
            Workshop Service Notes & Fluid Specs
          </span>

          <textarea
            name="serviceNotes"
            value={form.serviceNotes}
            onChange={update}
            rows={4}
            required
            placeholder="Preferred oil, service requirements, fluid specifications..."
            className={inputClass}
          />
        </label>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}

          {saving
            ? "Saving..."
            : editing
              ? "Save Vehicle"
              : "Add Vehicle"}
        </button>
      </div>
    </form>
  );
}

export default function MyProfile() {
  const [profile, setProfile] = useState(profileDefaults);
  const [vehicles, setVehicles] = useState([]);

  const [profileForm, setProfileForm] = useState(profileDefaults);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [modal, setModal] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fullName =
    `${profile.firstName} ${profile.lastName}`.trim();

  const loadProfile = async () => {
    setLoading(true);

    try {
      const [profileResponse, vehiclesResponse] =
        await Promise.all([
          api.get("/customer/profile"),
          api.get("/customer/vehicles"),
        ]);

      const profileData =
        profileResponse.data.profile;

      const vehicleData =
        vehiclesResponse.data.vehicles;

      setProfile({
        ...profileDefaults,
        ...profileData,
      });

      setVehicles(
        Array.isArray(vehicleData) ? vehicleData : [],
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load your profile. Please login again if your session expired.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const openProfileEditor = () => {
    setProfileForm({
      residentialAddress:
        profile.residentialAddress || "",
      drivingLicenseNumber:
        profile.drivingLicenseNumber || "",
    });

    setModal("profile");
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    if (
      !profileForm.residentialAddress.trim() ||
      !profileForm.drivingLicenseNumber.trim()
    ) {
      toast.error("Please complete all profile fields.");
      return;
    }

    setSaving(true);

    try {
      const response = await api.put(
        "/customer/profile",
        profileForm,
      );

      setProfile(response.data.profile);
      setModal(null);

      toast.success("Profile updated successfully.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const openAddVehicle = () => {
    setSelectedVehicle(null);
    setModal("addVehicle");
  };

  const openEditVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    setModal("editVehicle");
  };

  const saveVehicle = async (form) => {
    setSaving(true);

    const editing = modal === "editVehicle";

    try {
      const response = editing
        ? await api.put(
          `/customer/vehicles/${selectedVehicle._id}`,
          form,
        )
        : await api.post("/customer/vehicles", form);

      const savedVehicle = response.data.vehicle;

      if (editing) {
        setVehicles((current) =>
          current.map((vehicle) =>
            String(vehicle._id) ===
              String(savedVehicle._id)
              ? savedVehicle
              : vehicle,
          ),
        );
      } else {
        setVehicles((current) => [
          savedVehicle,
          ...current,
        ]);
      }

      setModal(null);
      setSelectedVehicle(null);

      toast.success(
        editing
          ? "Vehicle updated successfully."
          : "Vehicle added successfully.",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to save vehicle details.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <LoaderCircle
            size={22}
            className="animate-spin text-orange-500"
          />
          Loading your profile...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EFF4FF] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>

            <h1 className="mt-1 text-2xl font-bold text-[#102338]">
              My Profile
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your personal information and vehicles.
            </p>
          </div>

          <button
            type="button"
            onClick={loadProfile}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Customer profile */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <SectionHeader
              icon={UserRound}
              title="Personal Information"
              description="Your registered account information."
            />

            <button
              type="button"
              onClick={openProfileEditor}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem
              icon={UserRound}
              label="First Name"
              value={profile.firstName}
            />

            <InfoItem
              icon={UserRound}
              label="Last Name"
              value={profile.lastName}
            />

            <InfoItem
              icon={Mail}
              label="Email Address"
              value={profile.email}
            />

            <InfoItem
              icon={Phone}
              label="Phone Number"
              value={profile.phone}
            />

            <InfoItem
              icon={MapPin}
              label="Residential Address"
              value={profile.residentialAddress}
            />

            <InfoItem
              icon={ShieldCheck}
              label="Driving License Number"
              value={profile.drivingLicenseNumber}
            />

            <InfoItem
              icon={ShieldCheck}
              label="Customer ID"
              value={profile.customerId}
            />

            <InfoItem
              icon={CalendarDays}
              label="Member Since"
              value={
                profile.createdAt
                  ? new Date(
                    profile.createdAt,
                  ).toLocaleDateString()
                  : "—"
              }
            />
          </div>
        </section>

        {/* Vehicle section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <SectionHeader
              icon={CarFront}
              title="My Vehicles"
              description="Vehicles registered under your account."
            />

            <button
              type="button"
              onClick={openAddVehicle}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#102338] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#184B65]"
            >
              <Plus size={17} />
              Add Vehicle
            </button>
          </div>

          {vehicles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <CarFront
                size={36}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-3 text-sm font-bold text-slate-700">
                No vehicles registered
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Add your vehicle to manage its information.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {vehicles.map((vehicle) => (
                <article
                  key={vehicle._id}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex items-start justify-between gap-3 bg-[#102338] p-4 text-white">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10">
                        <CarFront size={23} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold">
                          {vehicle.make || "Vehicle"}{" "}
                          {vehicle.model}
                        </h3>

                        <p className="mt-1 text-xs text-slate-300">
                          {vehicle.registrationNumber}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditVehicle(vehicle)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold text-white hover:bg-orange-600"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4">
                    <VehicleInfo
                      icon={CalendarDays}
                      label="Year"
                      value={vehicle.manufacturingYear}
                    />

                    <VehicleInfo
                      icon={Gauge}
                      label="Odometer"
                      value={
                        vehicle.currentOdometer != null
                          ? `${vehicle.currentOdometer} km`
                          : "—"
                      }
                    />

                    <VehicleInfo
                      icon={Fuel}
                      label="Fuel Type"
                      value={vehicle.fuelType}
                    />

                    <VehicleInfo
                      icon={CarFront}
                      label="Drivetrain"
                      value={vehicle.drivetrain}
                    />

                    <VehicleInfo
                      icon={UserRound}
                      label="Primary Driver"
                      value={vehicle.primaryDriver}
                    />

                    <VehicleInfo
                      icon={ShieldCheck}
                      label="Insurance"
                      value={vehicle.insuranceProvider}
                    />

                    <div className="col-span-2 rounded-lg bg-[#eef3ff] p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                        <Wrench size={14} />
                        Workshop Notes
                      </div>

                      <p className="mt-2 whitespace-pre-wrap break-words text-xs text-slate-700">
                        {vehicle.serviceNotes || "—"}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Edit profile modal */}
      {modal === "profile" && (
        <Modal
          title="Edit Personal Information"
          subtitle="Update your residential address and driving license."
          onClose={() => setModal(null)}
        >
          <form onSubmit={saveProfile} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="First Name"
                value={profile.firstName}
                readOnly
                required={false}
              />

              <Field
                label="Last Name"
                value={profile.lastName}
                readOnly
                required={false}
              />

              <Field
                label="Email Address"
                value={profile.email}
                readOnly
                required={false}
              />

              <Field
                label="Phone Number"
                value={profile.phone}
                readOnly
                required={false}
              />

              <Field
                label="Residential Address"
                name="residentialAddress"
                value={profileForm.residentialAddress}
                onChange={(event) =>
                  setProfileForm((current) => ({
                    ...current,
                    residentialAddress: event.target.value,
                  }))
                }
                placeholder="Enter your residential address"
              />

              <Field
                label="Driving License Number"
                name="drivingLicenseNumber"
                value={profileForm.drivingLicenseNumber}
                onChange={(event) =>
                  setProfileForm((current) => ({
                    ...current,
                    drivingLicenseNumber: event.target.value,
                  }))
                }
                placeholder="Enter your license number"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={saving}
                className="rounded-lg px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={16} />
                )}

                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add or edit vehicle modal */}
      {(modal === "addVehicle" || modal === "editVehicle") && (
        <Modal
          title={
            modal === "editVehicle"
              ? "Edit Vehicle"
              : "Add New Vehicle"
          }
          subtitle="Enter all vehicle information before saving."
          onClose={() => {
            setModal(null);
            setSelectedVehicle(null);
          }}
        >
          <VehicleForm
            initialData={selectedVehicle}
            editing={modal === "editVehicle"}
            saving={saving}
            onCancel={() => {
              setModal(null);
              setSelectedVehicle(null);
            }}
            onSave={saveVehicle}
          />
        </Modal>
      )}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl bg-[#eef3ff] p-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#184B65]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] text-slate-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-[#102338]">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

function VehicleInfo({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-lg bg-[#eef3ff] p-3">
      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <Icon size={13} />
        {label}
      </div>

      <p className="mt-1 break-words text-xs font-bold text-[#102338]">
        {value || "—"}
      </p>
    </div>
  );
}
