
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Plus,
  Search,
  RefreshCw,
  X,
  AlertTriangle,
  ShieldCheck,
  CalendarDays,
  Pencil,
  Trash2,
  CarFront,
  UserRound,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../services/api";

const initialForm = {
  vehicleId: "",
  documentType: "insurance",
  expiryDate: "",
};

function getList(data, key) {
  const result = data?.data ?? data;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.[key])) return result[key];

  return [];
}

function getId(value) {
  if (value && typeof value === "object") {
    return value._id || "";
  }

  return value || "";
}

function getDateInputValue(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getExpiryInfo(document) {
  if (!document.expiryDate) {
    return { label: "Date unavailable", days: null };
  }

  const expiry = new Date(document.expiryDate);

  if (Number.isNaN(expiry.getTime())) {
    return { label: "Date unavailable", days: null };
  }

  const today = new Date();

  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const expiryUTC = Date.UTC(
    expiry.getUTCFullYear(),
    expiry.getUTCMonth(),
    expiry.getUTCDate()
  );

  const days = Math.round((expiryUTC - todayUTC) / 86400000);

  if (days < 0) return { label: "Expired", days };
  if (days === 0) return { label: "Expires today", days };
  if (days <= 7) return { label: `${days} days left`, days };
  if (days <= 30) return { label: `${days} days left`, days };

  return { label: "Active", days };
}

function getStatusInfo(document) {
  if (document.status === "renewal-pending") {
    return {
      label: "Renewal pending",
      style: "bg-amber-50 text-amber-700",
    };
  }

  const expiry = getExpiryInfo(document);

  if (expiry.days === null) {
    return {
      label: "Date unavailable",
      style: "bg-slate-100 text-slate-600",
    };
  }

  if (expiry.days < 0) {
    return {
      label: "Expired",
      style: "bg-rose-50 text-rose-700",
    };
  }

  if (expiry.days === 0) {
    return {
      label: "Expires today",
      style: "bg-amber-50 text-amber-700",
    };
  }

  if (document.status === "renewed") {
    return {
      label: "Renewed",
      style: "bg-emerald-50 text-emerald-700",
    };
  }

  if (expiry.days <= 7) {
    return {
      label: `${expiry.days} days left`,
      style: "bg-amber-50 text-amber-700",
    };
  }

  return {
    label: "Active",
    style: "bg-emerald-50 text-emerald-700",
  };
}

function StatCard({ label, value, description, icon: Icon, iconStyle }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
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
    </article>
  );
}

function StatusBadge({ document }) {
  const status = getStatusInfo(document);

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${status.style}`}
    >
      {status.label}
    </span>
  );
}

export default function DocumentManagement() {
  const [documents, setDocuments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [editingDocument, setEditingDocument] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [documentResponse, vehicleResponse, customerResponse] =
        await Promise.all([
          api.get("/documents"),
          api.get("/vehicles"),
          api.get("/customers"),
        ]);

      setDocuments(getList(documentResponse.data, "documents"));
      setVehicles(getList(vehicleResponse.data, "vehicles"));
      setCustomers(getList(customerResponse.data, "customers"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load documents. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const vehicleMap = useMemo(
    () => new Map(vehicles.map((vehicle) => [vehicle._id, vehicle])),
    [vehicles]
  );

  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [customer._id, customer])),
    [customers]
  );

  const getVehicle = useCallback(
    (document) => {
      const vehicle = document.vehicleId;

      if (vehicle && typeof vehicle === "object") return vehicle;

      return vehicleMap.get(vehicle) || null;
    },
    [vehicleMap]
  );

  const getOwner = useCallback(
    (document) => {
      const vehicle = getVehicle(document);
      const customer = vehicle?.customerId;

      if (customer && typeof customer === "object") return customer;

      return customerMap.get(customer) || null;
    },
    [getVehicle, customerMap]
  );

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return documents.filter((document) => {
      const vehicle = getVehicle(document);
      const owner = getOwner(document);

      const matchesSearch =
        !query ||
        [
          vehicle?.registrationNumber,
          owner?.name,
          owner?.phone,
          document.documentType,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesType =
        typeFilter === "all" || document.documentType === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [documents, search, typeFilter, getVehicle, getOwner]);

  const summary = useMemo(() => {
    let expired = 0;
    let upcoming = 0;
    let pending = 0;

    documents.forEach((document) => {
      if (document.status === "renewal-pending") {
        pending += 1;
      }

      const days = getExpiryInfo(document).days;

      if (days === null) return;
      if (days < 0) expired += 1;
      if (days >= 0 && days <= 30) upcoming += 1;
    });

    return {
      total: documents.length,
      expired,
      upcoming,
      pending,
    };
  }, [documents]);

  function resetForm() {
    setForm(initialForm);
    setEditingDocument(null);
    setShowForm(false);
  }

  function openAddForm() {
    setForm(initialForm);
    setEditingDocument(null);
    setShowForm(true);
  }

  function handleEdit(document) {
    setEditingDocument(document);

    setForm({
      vehicleId: getId(document.vehicleId),
      documentType: document.documentType || "insurance",
      expiryDate: getDateInputValue(document.expiryDate),
    });

    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.vehicleId || !form.expiryDate) {
      toast.error("Select a vehicle and expiry date.");
      return;
    }

   const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const selectedDate = new Date(`${form.expiryDate}T00:00:00.000Z`);

if (
  !datePattern.test(form.expiryDate) ||
  Number.isNaN(selectedDate.getTime()) ||
  selectedDate.toISOString().slice(0, 10) !== form.expiryDate
) {
  toast.error("Enter a valid expiry date.");
  return;
}
    const payload = {
      vehicleId: form.vehicleId,
      documentType: form.documentType,
      expiryDate: form.expiryDate,
    };

    try {
      setSaving(true);

      if (editingDocument) {
        // Requires PATCH /api/documents/:id in the backend.
        await api.patch(`/documents/${editingDocument._id}`, payload);
        toast.success("Document updated successfully!");
      } else {
        await api.post("/documents", {
          ...payload,
          status: "active",
        });
        toast.success("Document added successfully!");
      }

      resetForm();
      await fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (editingDocument
            ? "Unable to update document. Check the backend update route."
            : "Unable to add document.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(document) {
    const vehicle = getVehicle(document);
    const registration = vehicle?.registrationNumber || "this vehicle";
    const documentType =
      document.documentType === "puc" ? "PUC" : "insurance";

    const confirmed = window.confirm(
      `Delete the ${documentType} record for ${registration}?\n\n` +
        "This removes the document record. It cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingId(document._id);

      // Requires DELETE /api/documents/:id in the backend.
      await api.delete(`/documents/${document._id}`);

      setDocuments((previous) =>
        previous.filter((item) => item._id !== document._id)
      );

      toast.success("Document deleted successfully!");
    } catch (err) {
      console.error("Delete document error:", err);

      toast.error(
        err.response?.data?.message ||
          "Unable to delete document. Check the backend delete route."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleStatusChange(document, newStatus) {
    let newExpiryDate;

    if (newStatus === "renewed") {
      newExpiryDate = window.prompt(
        "Enter the new expiry date (YYYY-MM-DD):",
        getDateInputValue(document.expiryDate)
      );

      if (!newExpiryDate) return;

      const parsedDate = new Date(`${newExpiryDate}T00:00:00Z`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(newExpiryDate) ||
        parsedDate.toISOString().slice(0, 10) !== newExpiryDate
      ) {
        toast.error("Enter a valid date in YYYY-MM-DD format.");
        return;
      }
    }

    try {
      setUpdatingId(document._id);

      const payload = { status: newStatus };

      if (newStatus === "renewed") {
        payload.expiryDate = newExpiryDate;
      }

      await api.patch(`/documents/${document._id}/status`, payload);

      toast.success("Document status updated.");
      await fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Unable to update document status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fc] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-600 p-3.5 text-white shadow-lg shadow-blue-200">
              <FileText size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Insurance & PUC
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage document expiry dates and renewal records.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            disabled={vehicles.length === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            Add Document
          </button>
        </header>

        {/* Summary cards */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Document overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor expiry dates and records that need attention.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Documents"
              value={loading ? "—" : summary.total.toLocaleString("en-IN")}
              description="Registered insurance and PUC records"
              icon={FileText}
              iconStyle="bg-blue-50 text-blue-600"
            />

            <StatCard
              label="Expiring Within 30 Days"
              value={loading ? "—" : summary.upcoming.toLocaleString("en-IN")}
              description="Expiry date is approaching"
              icon={CalendarDays}
              iconStyle="bg-amber-50 text-amber-700"
            />

            <StatCard
              label="Expired Documents"
              value={loading ? "—" : summary.expired.toLocaleString("en-IN")}
              description="Documents past their expiry date"
              icon={AlertTriangle}
              iconStyle="bg-rose-50 text-rose-600"
            />

            <StatCard
              label="Renewal Pending"
              value={loading ? "—" : summary.pending.toLocaleString("en-IN")}
              description="Records marked for renewal"
              icon={Clock3}
              iconStyle="bg-violet-50 text-violet-600"
            />
          </div>
        </section>

        {/* Document directory */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Document register
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search, edit, and manage insurance and PUC records.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search vehicle or owner..."
                  aria-label="Search documents"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </label>

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                aria-label="Filter document type"
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              >
                <option value="all">All documents</option>
                <option value="insurance">Insurance</option>
                <option value="puc">PUC</option>
              </select>

              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                aria-label="Refresh documents"
                title="Refresh documents"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-3 transition hover:bg-slate-50 disabled:opacity-50"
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
              <AlertTriangle size={20} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">Unable to load documents</p>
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
                Loading document records...
              </p>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
                <ShieldCheck size={28} />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {search || typeFilter !== "all"
                  ? "No matching documents"
                  : "No documents registered yet"}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                {search || typeFilter !== "all"
                  ? "Try changing your search or document filter."
                  : vehicles.length === 0
                    ? "Register a vehicle before adding insurance or PUC records."
                    : "Add a document to start tracking expiry dates."}
              </p>

              {!search && typeFilter === "all" && vehicles.length > 0 && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Add Document
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Vehicle</th>
                      <th className="px-4 py-4 font-semibold">Owner</th>
                      <th className="px-4 py-4 font-semibold">Document</th>
                      <th className="px-4 py-4 font-semibold">Expiry date</th>
                      <th className="px-4 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredDocuments.map((document) => {
                      const vehicle = getVehicle(document);
                      const owner = getOwner(document);
                      const isDeleting = deletingId === document._id;
                      const isUpdating = updatingId === document._id;

                      return (
                        <tr
                          key={document._id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                                <CarFront size={20} />
                              </div>
                              <span className="font-bold uppercase text-slate-800">
                                {vehicle?.registrationNumber || "—"}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <p className="font-medium text-slate-800">
                              {owner?.name || "—"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {owner?.phone || ""}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize text-slate-600">
                              {document.documentType === "puc"
                                ? "PUC Certificate"
                                : "Vehicle Insurance"}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <p className="font-medium text-slate-700">
                              {formatDate(document.expiryDate)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {getExpiryInfo(document).label}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex min-w-40 flex-col items-start gap-2">
                              <StatusBadge document={document} />

                              <select
                                value={document.status || "active"}
                                disabled={isUpdating || isDeleting}
                                onChange={(event) =>
                                  handleStatusChange(
                                    document,
                                    event.target.value
                                  )
                                }
                                aria-label={`Update status for ${document.documentType}`}
                                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs outline-none focus:border-blue-400 disabled:opacity-50"
                              >
                                <option value="active">Active</option>
                                <option value="expired">Expired</option>
                                <option value="renewal-pending">
                                  Renewal Pending
                                </option>
                                <option value="renewed">Renewed</option>
                              </select>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleEdit(document)}
                                disabled={isDeleting || isUpdating}
                                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                              >
                                <Pencil size={15} />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(document)}
                                disabled={isDeleting || isUpdating}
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

              {/* Mobile document cards */}
              <div className="space-y-3 p-4 md:hidden">
                {filteredDocuments.map((document) => {
                  const vehicle = getVehicle(document);
                  const owner = getOwner(document);
                  const isDeleting = deletingId === document._id;
                  const isUpdating = updatingId === document._id;

                  return (
                    <article
                      key={document._id}
                      className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200"
                    >
                      <div className="flex items-start gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                          <FileText size={21} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="break-words font-bold uppercase text-slate-900">
                            {vehicle?.registrationNumber || "Vehicle unavailable"}
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            {document.documentType === "puc"
                              ? "PUC Certificate"
                              : "Vehicle Insurance"}
                          </p>
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                            <UserRound size={14} />
                            {owner?.name || "Owner unavailable"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {owner?.phone || "Phone unavailable"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                        <div>
                          <p className="text-xs text-slate-500">Expiry date</p>
                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatDate(document.expiryDate)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Current status</p>
                          <div className="mt-1">
                            <StatusBadge document={document} />
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label
                          htmlFor={`status-${document._id}`}
                          className="mb-2 block text-xs font-semibold text-slate-600"
                        >
                          Update status
                        </label>
                        <select
                          id={`status-${document._id}`}
                          value={document.status || "active"}
                          disabled={isUpdating || isDeleting}
                          onChange={(event) =>
                            handleStatusChange(document, event.target.value)
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-400 disabled:opacity-50"
                        >
                          <option value="active">Active</option>
                          <option value="expired">Expired</option>
                          <option value="renewal-pending">
                            Renewal Pending
                          </option>
                          <option value="renewed">Renewed</option>
                        </select>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(document)}
                          disabled={isDeleting || isUpdating}
                          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(document)}
                          disabled={isDeleting || isUpdating}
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
              Showing {loading ? 0 : filteredDocuments.length} of{" "}
              {loading ? "—" : documents.length} documents
            </p>
            <p className="text-xs text-slate-400">
              Manage expiry dates and renewal status for each record.
            </p>
          </div>
        </section>

        {/* Add/edit document modal */}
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
              aria-labelledby="document-form-title"
              className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-slate-100 p-6 sm:p-7">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    {editingDocument ? (
                      <Pencil size={21} />
                    ) : (
                      <FileText size={21} />
                    )}
                  </div>

                  <div>
                    <h2
                      id="document-form-title"
                      className="text-xl font-bold text-slate-900"
                    >
                      {editingDocument ? "Edit document" : "Add document"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {editingDocument
                        ? "Update the document details below."
                        : "Register insurance or PUC expiry details."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={resetForm}
                  aria-label="Close document form"
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>

              {vehicles.length === 0 ? (
                <div className="p-6">
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Register a vehicle before adding its documents.
                  </p>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7">
                  <div>
                    <label
                      htmlFor="document-vehicle"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Vehicle <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="document-vehicle"
                      name="vehicleId"
                      value={form.vehicleId}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="">Select a vehicle</option>
                      {vehicles.map((vehicle) => {
                        const customerId = getId(vehicle.customerId);
                        const customer =
                          typeof vehicle.customerId === "object"
                            ? vehicle.customerId
                            : customerMap.get(customerId);

                        return (
                          <option key={vehicle._id} value={vehicle._id}>
                            {vehicle.registrationNumber || "Unknown vehicle"} —{" "}
                            {customer?.name || "Owner"}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="document-type"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Document type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="document-type"
                      name="documentType"
                      value={form.documentType}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    >
                      <option value="insurance">Vehicle Insurance</option>
                      <option value="puc">PUC Certificate</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="document-expiry"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Expiry date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="document-expiry"
                      type="date"
                      name="expiryDate"
                      value={form.expiryDate}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-blue-600"
                      />
                      <p className="text-xs leading-5 text-slate-600">
                        Keep expiry dates accurate so the renewal dashboard
                        can highlight records requiring attention. Real SMS
                        and WhatsApp delivery are not enabled here.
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
                      disabled={saving}
                      className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving
                        ? "Saving..."
                        : editingDocument
                          ? "Save Changes"
                          : "Add Document"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
