
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CarFront,
  Plus,
  Search,
  RefreshCw,
  X,
  UserRound,
  AlertCircle,
  Pencil,
  Trash2,
  ShieldCheck,
  Users,
  CheckCircle2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../services/api";

const initialForm = {
  customerId: "",
  registrationNumber: "",
  vehicleType: "four-wheeler",
};

const vehicleTypes = [
  { value: "two-wheeler", label: "Two-wheeler" },
  { value: "three-wheeler", label: "Three-wheeler" },
  { value: "four-wheeler", label: "Four-wheeler" },
  { value: "commercial", label: "Commercial" },
  { value: "other", label: "Other" },
];

function extractList(responseData, key) {
  const result = responseData?.data ?? responseData;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.[key])) return result[key];

  return [];
}

function getCustomer(vehicle) {
  const customer = vehicle?.customerId;

  if (customer && typeof customer === "object") {
    return customer;
  }

  return null;
}

function getOwner(vehicle, customers) {
  const populatedCustomer = getCustomer(vehicle);

  if (populatedCustomer) return populatedCustomer;

  const customerId = vehicle?.customerId;

  return customers.find(
    (customer) => customer._id === customerId
  ) || null;
}

function getVehicleTypeLabel(value) {
  return (
    vehicleTypes.find((type) => type.value === value)?.label ||
    value?.replaceAll("-", " ") ||
    "Other"
  );
}

function StatCard({ label, value, description, icon: Icon, iconStyle }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconStyle}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function VehicleManagement() {
  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [editingVehicle, setEditingVehicle] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [vehicleResponse, customerResponse] = await Promise.all([
        api.get("/vehicles"),
        api.get("/customers"),
      ]);

      setVehicles(extractList(vehicleResponse.data, "vehicles"));
      setCustomers(extractList(customerResponse.data, "customers"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load vehicles or customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return vehicles;

    return vehicles.filter((vehicle) => {
      const customer = getOwner(vehicle, customers);

      const searchableText = [
        vehicle.registrationNumber,
        customer?.name,
        customer?.phone,
        getVehicleTypeLabel(vehicle.vehicleType),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [vehicles, customers, search]);

  function resetForm() {
    setForm(initialForm);
    setEditingVehicle(null);
    setShowForm(false);
  }

  function openAddForm() {
    setEditingVehicle(null);
    setForm(initialForm);
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleEdit(vehicle) {
    setEditingVehicle(vehicle);

    setForm({
      customerId:
        typeof vehicle.customerId === "object"
          ? vehicle.customerId?._id || ""
          : vehicle.customerId || "",
      registrationNumber: vehicle.registrationNumber || "",
      vehicleType: vehicle.vehicleType || "four-wheeler",
    });

    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.customerId) {
      toast.error("Please select a customer.");
      return;
    }

    const registrationNumber = form.registrationNumber
      .trim()
      .toUpperCase();

    if (!registrationNumber) {
      toast.error("Enter the vehicle registration number.");
      return;
    }

    const payload = {
      customerId: form.customerId,
      registrationNumber,
      vehicleType: form.vehicleType,
    };

    try {
      setSaving(true);

      if (editingVehicle) {
        await api.patch(`/vehicles/${editingVehicle._id}`, payload);
        toast.success("Vehicle updated successfully!");
      } else {
        await api.post("/vehicles", payload);
        toast.success("Vehicle registered successfully!");
      }

      resetForm();
      await fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (editingVehicle
            ? "Failed to update vehicle."
            : "Failed to register vehicle.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(vehicle) {
    const registration = vehicle.registrationNumber || "this vehicle";

    const confirmed = window.confirm(
      `Are you sure you want to delete ${registration}?\n\n` +
        "This action may affect linked records. Continue only if you intend to remove this vehicle."
    );

    if (!confirmed) return;

    try {
      setDeletingId(vehicle._id);

      await api.delete(`/vehicles/${vehicle._id}`);

      toast.success("Vehicle deleted successfully!");

      setVehicles((previous) =>
        previous.filter((item) => item._id !== vehicle._id)
      );

      // Refresh server data so linked records and counts stay current.
      await fetchData();
    } catch (err) {
      console.error("Delete vehicle error:", err);

      toast.error(
        err.response?.data?.message ||
          "Unable to delete vehicle. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fc] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">
        {/* Page header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-600 p-3.5 text-white shadow-lg shadow-blue-200">
              <CarFront size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Vehicle Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage registered vehicles and their owners.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            disabled={customers.length === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            Register Vehicle
          </button>
        </header>

        {/* Statistics */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Vehicle overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your vehicle and customer records at a glance.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              label="Registered Vehicles"
              value={
                loading ? "—" : vehicles.length.toLocaleString("en-IN")
              }
              description="Vehicles currently registered"
              icon={CarFront}
              iconStyle="bg-blue-50 text-blue-600"
            />

            <StatCard
              label="Available Customers"
              value={
                loading ? "—" : customers.length.toLocaleString("en-IN")
              }
              description="Customers available to link"
              icon={Users}
              iconStyle="bg-violet-50 text-violet-600"
            />
          </div>
        </section>

        {/* Vehicle directory */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Vehicle directory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search by registration number, owner, phone, or vehicle type.
              </p>
            </div>

            <div className="flex gap-2">
              <label className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search vehicles..."
                  aria-label="Search vehicles"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </label>

              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                aria-label="Refresh vehicles"
                title="Refresh vehicles"
                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          {error && (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">Unable to load vehicles</p>
                <p className="mt-1">{error}</p>
              </div>
              <button
                type="button"
                onClick={fetchData}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center">
              <RefreshCw
                size={24}
                className="mx-auto animate-spin text-blue-600"
              />
              <p className="mt-3 text-sm text-slate-500">
                Loading vehicle records...
              </p>
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
                <CarFront size={28} />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {search ? "No matching vehicles" : "No vehicles registered yet"}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                {search
                  ? "Try another registration number, owner, or vehicle type."
                  : customers.length === 0
                    ? "Add a customer before registering a vehicle."
                    : "Register your first vehicle to get started."}
              </p>

              {!search && customers.length > 0 && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Register Vehicle
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Registration</th>
                      <th className="px-4 py-4 font-semibold">Vehicle type</th>
                      <th className="px-4 py-4 font-semibold">Owner</th>
                      <th className="px-4 py-4 font-semibold">Phone</th>
                      <th className="px-5 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredVehicles.map((vehicle) => {
                      const customer = getOwner(vehicle, customers);
                      const isDeleting = deletingId === vehicle._id;

                      return (
                        <tr
                          key={vehicle._id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                                <CarFront size={20} />
                              </div>
                              <span className="font-bold uppercase text-slate-800">
                                {vehicle.registrationNumber}
                              </span>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                              {getVehicleTypeLabel(vehicle.vehicleType)}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <span className="flex items-center gap-2 font-medium text-slate-700">
                              <UserRound
                                size={16}
                                className="text-slate-400"
                              />
                              {customer?.name || "Customer unavailable"}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                            {customer?.phone || "—"}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleEdit(vehicle)}
                                disabled={isDeleting}
                                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                              >
                                <Pencil size={15} />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(vehicle)}
                                disabled={isDeleting}
                                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 size={15} />
                                {isDeleting ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-4 md:hidden">
                {filteredVehicles.map((vehicle) => {
                  const customer = getOwner(vehicle, customers);
                  const isDeleting = deletingId === vehicle._id;

                  return (
                    <article
                      key={vehicle._id}
                      className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200"
                    >
                      <div className="flex items-start gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                          <CarFront size={22} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="break-words font-bold uppercase text-slate-900">
                            {vehicle.registrationNumber}
                          </p>

                          <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                            {getVehicleTypeLabel(vehicle.vehicleType)}
                          </span>

                          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700">
                            <UserRound size={15} className="text-slate-400" />
                            {customer?.name || "Customer unavailable"}
                          </p>

                          <p className="mt-1 break-words text-xs text-slate-500">
                            {customer?.phone || "Phone unavailable"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(vehicle)}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(vehicle)}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-slate-500">
              Showing {loading ? 0 : filteredVehicles.length} of{" "}
              {loading ? "—" : vehicles.length} vehicles
            </p>
            <p className="text-xs text-slate-400">
              Vehicle records are managed by authorized administrators.
            </p>
          </div>
        </section>

        {/* Add/edit vehicle modal */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                resetForm();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="vehicle-form-title"
              className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-slate-100 p-6 sm:p-7">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    {editingVehicle ? (
                      <Pencil size={21} />
                    ) : (
                      <CarFront size={21} />
                    )}
                  </div>

                  <div>
                    <h2
                      id="vehicle-form-title"
                      className="text-xl font-bold text-slate-900"
                    >
                      {editingVehicle ? "Edit vehicle" : "Register vehicle"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {editingVehicle
                        ? "Update the vehicle information below."
                        : "Enter the vehicle and owner details."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={resetForm}
                  aria-label="Close vehicle form"
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7">
                <div>
                  <label
                    htmlFor="vehicle-customer"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Vehicle owner <span className="text-rose-500">*</span>
                  </label>

                  <select
                    id="vehicle-customer"
                    name="customerId"
                    value={form.customerId}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  >
                    <option value="">Select a customer</option>
                    {customers.map((customer) => (
                      <option key={customer._id} value={customer._id}>
                        {customer.name} — {customer.phone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="vehicle-registration"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Registration number{" "}
                    <span className="text-rose-500">*</span>
                  </label>

                  <input
                    id="vehicle-registration"
                    name="registrationNumber"
                    value={form.registrationNumber}
                    onChange={handleChange}
                    required
                    maxLength={20}
                    autoComplete="off"
                    placeholder="e.g. UP32AB1234"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm uppercase outline-none transition placeholder:normal-case focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vehicle-type"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Vehicle type <span className="text-rose-500">*</span>
                  </label>

                  <select
                    id="vehicle-type"
                    name="vehicleType"
                    value={form.vehicleType}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  >
                    {vehicleTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      size={19}
                      className="mt-0.5 shrink-0 text-blue-600"
                    />
                    <p className="text-xs leading-5 text-slate-600">
                      Insurance and PUC expiry details are managed separately
                      in the Documents section.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={resetForm}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || customers.length === 0}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingVehicle
                        ? "Save Changes"
                        : "Register Vehicle"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
