
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../services/api";
import {
  LayoutDashboard,
  Users,
  CarFront,
  ShieldCheck,
  FileCheck,
  RefreshCw,
  AlertCircle,
  Download,
  CalendarDays,
  Clock3,
  ArrowRight,
  Search,
  Plus,
  CheckCircle2,
  MessageSquare,
  Eye,
} from "lucide-react";

const ROUTES = {
  customers: "/admin/customers",
  vehicles: "/admin/vehicles",
  documents: "/admin/documents",
};

const statsConfig = [
  {
    key: "totalCustomers",
    label: "Total Customers",
    detail: "Registered customer records",
    icon: Users,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    key: "totalVehicles",
    label: "Registered Vehicles",
    detail: "Vehicles linked to customers",
    icon: CarFront,
    iconStyle: "bg-violet-50 text-violet-600",
  },
  {
    key: "totalDocuments",
    label: "Insurance & PUC Records",
    detail: "Documents being tracked",
    icon: ShieldCheck,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
  {
    key: "expiredDocuments",
    label: "Expired Documents",
    detail: "Open register to review",
    icon: AlertCircle,
    iconStyle: "bg-rose-50 text-rose-600",
    to: ROUTES.documents,
  },
];

function extractList(responseData, key) {
  const result = responseData?.data ?? responseData;

  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.[key])) return result[key];

  return [];
}

function getExpiryInfo(document) {
  if (!document?.expiryDate) {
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
  if (days <= 7) return { label: `${days} day${days === 1 ? "" : "s"} left`, days };
  if (days <= 30) return { label: `${days} days left`, days };

  return { label: "Upcoming", days };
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

function getVehicle(document) {
  const vehicle = document?.vehicleId ?? document?.vehicle;
  return vehicle && typeof vehicle === "object" ? vehicle : {};
}

function getOwner(document) {
  const vehicle = getVehicle(document);
  const owner =
    vehicle.customerId ?? document?.customerId ?? document?.owner;

  return owner && typeof owner === "object" ? owner : {};
}

function getRegistration(document) {
  const vehicle = getVehicle(document);

  return (
    vehicle.registrationNumber ??
    document?.registrationNumber ??
    "Registration unavailable"
  );
}

function getDocumentLabel(type) {
  if (type === "insurance") return "Insurance";
  if (type === "puc") return "PUC";
  return type || "Document";
}

function getStatus(document) {
  if (document.status === "renewed") return "Renewed";
  if (document.status === "renewal-pending") return "Renewal pending";
  return getExpiryInfo(document).label;
}

function StatusBadge({ document }) {
  const status = getStatus(document);
  const days = getExpiryInfo(document).days;

  let style = "bg-blue-50 text-blue-700";

  if (status === "Expired" || status === "Expires today") {
    style = "bg-rose-50 text-rose-700";
  } else if (status === "Renewed") {
    style = "bg-emerald-50 text-emerald-700";
  } else if (
    status === "Renewal pending" ||
    (days !== null && days >= 0 && days <= 7)
  ) {
    style = "bg-amber-50 text-amber-700";
  } else if (status === "Date unavailable") {
    style = "bg-slate-100 text-slate-600";
  }

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
}

function SummaryCard({ item, value, loading }) {
  const Icon = item.icon;
  const count = Number(value ?? 0);

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {item.label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {loading ? "—" : count.toLocaleString("en-IN")}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${item.iconStyle}`}>
          <Icon size={21} />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {item.key === "expiredDocuments" ? (
          <AlertCircle size={14} className="shrink-0 text-rose-500" />
        ) : (
          <CheckCircle2 size={14} className="shrink-0 text-emerald-500" />
        )}

        <span
          className={`text-xs ${
            item.key === "expiredDocuments"
              ? "font-medium text-rose-600"
              : "text-slate-500"
          }`}
        >
          {item.key === "expiredDocuments" && !loading && count > 0
            ? `${count.toLocaleString("en-IN")} need attention`
            : item.detail}
        </span>
      </div>
    </>
  );

  const className = `block rounded-2xl border bg-white p-5 shadow-sm transition duration-200 ${
    item.key === "expiredDocuments"
      ? "border-rose-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md"
      : "border-slate-200/80 hover:-translate-y-0.5 hover:shadow-md"
  }`;

  return item.to ? (
    <Link to={item.to} className={className} aria-label={`View ${item.label}`}>
      {content}
    </Link>
  ) : (
    <article className={className}>{content}</article>
  );
}

function SectionTitle({ title, description }) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [documentsError, setDocumentsError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    setDocumentsError("");

    try {
      const [dashboardResult, documentsResult] = await Promise.allSettled([
        api.get("/dashboard"),
        api.get("/documents"),
      ]);

      if (dashboardResult.status === "fulfilled") {
        const result =
          dashboardResult.value.data?.data ?? dashboardResult.value.data;
        setStats(result ?? {});
      } else {
        setError(
          dashboardResult.reason?.response?.data?.message ??
            "Unable to load dashboard statistics."
        );
      }

      if (documentsResult.status === "fulfilled") {
        setDocuments(
          extractList(documentsResult.value.data, "documents")
        );
      } else {
        setDocumentsError(
          documentsResult.reason?.response?.data?.message ??
            "Unable to load renewal records."
        );
      }
    } catch {
      setError("An unexpected error occurred while loading the dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const renewalDocuments = useMemo(() => {
    return documents
      .filter((document) => {
        if (!document.expiryDate || document.status === "renewed") {
          return false;
        }

        const days = getExpiryInfo(document).days;
        return days !== null && days <= 30;
      })
      .sort(
        (a, b) =>
          getExpiryInfo(a).days - getExpiryInfo(b).days
      );
  }, [documents]);

  const filteredRenewals = useMemo(() => {
    const query = search.trim().toLowerCase();

    const results = renewalDocuments.filter((document) => {
      if (!query) return true;

      const owner = getOwner(document);

      return [
        getRegistration(document),
        owner.name,
        owner.phone,
        getDocumentLabel(document.documentType),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });

    return results.slice(0, 8);
  }, [renewalDocuments, search]);

  const documentBreakdown = useMemo(() => {
    let active = 0;
    let expired = 0;
    let pending = 0;
    let other = 0;

    documents.forEach((document) => {
      if (document.status === "renewal-pending") {
        pending += 1;
        return;
      }

      // "Renewed" describes workflow history. Use the expiry date
      // to determine whether the current document is actually expired.
      const days = getExpiryInfo(document).days;

      if (days === null) {
        other += 1;
      } else if (days < 0) {
        expired += 1;
      } else {
        active += 1;
      }
    });

    return {
      active,
      expired,
      pending,
      other,
      total: documents.length,
    };
  }, [documents]);

  async function handleExport() {
    try {
      setExporting(true);

      const response = await api.get("/export/customers", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `vehicle-care-customers-${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);

      toast.success("Excel file downloaded successfully!");
    } catch (err) {
      console.error("Excel export error:", err);
      toast.error("Unable to export customer data. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const chartTotal = documentBreakdown.total;
  const chartDenominator = chartTotal || 1;

  const activeEnd =
    (documentBreakdown.active / chartDenominator) * 360;

  const pendingEnd =
    activeEnd +
    (documentBreakdown.pending / chartDenominator) * 360;

  const expiredEnd =
    pendingEnd +
    (documentBreakdown.expired / chartDenominator) * 360;

  const chartBackground =
    chartTotal === 0
      ? "#e2e8f0"
      : `conic-gradient(
          #10b981 0deg ${activeEnd}deg,
          #f59e0b ${activeEnd}deg ${pendingEnd}deg,
          #f43f5e ${pendingEnd}deg ${expiredEnd}deg,
          #cbd5e1 ${expiredEnd}deg 360deg
        )`;

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-800">
      <div className="mx-auto max-w-[1500px] space-y-7 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-600 p-3.5 text-white shadow-lg shadow-blue-200">
              <LayoutDashboard size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Dashboard
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Overview of customers, vehicles, and document renewals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:flex">
              <CalendarDays size={17} className="text-blue-600" />
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-400">
                  Today
                </p>
                <p className="font-semibold text-slate-800">{todayLabel}</p>
              </div>
            </div>

            <button
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={16} />
              {exporting ? "Exporting..." : "Export to Excel"}
            </button>

            <button
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">Dashboard could not load</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>
            <button
              onClick={fetchDashboard}
              className="text-sm font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section>
          <SectionTitle
            title="Business overview"
            description="A quick snapshot of your registered records."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statsConfig.map((item) => (
              <SummaryCard
                key={item.key}
                item={item}
                value={stats[item.key]}
                loading={loading}
              />
            ))}
          </div>
        </section>

        {/* Renewal counters */}
        <section>
          <SectionTitle
            title="Upcoming renewals"
            description="Keep track of documents that need attention."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                key: "expiringIn7Days",
                label: "Within 7 days",
                icon: Clock3,
                style: "bg-amber-50 text-amber-700",
              },
              {
                key: "expiringIn15Days",
                label: "Within 15 days",
                icon: CalendarDays,
                style: "bg-blue-50 text-blue-700",
              },
              {
                key: "expiringIn30Days",
                label: "Within 30 days",
                icon: FileCheck,
                style: "bg-violet-50 text-violet-700",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  to={ROUTES.documents}
                  key={item.key}
                  className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {loading
                        ? "—"
                        : Number(stats[item.key] ?? 0).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className={`rounded-xl p-3 ${item.style}`}>
                    <Icon size={21} />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Renewal table and status chart */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.8fr)]">
          <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Documents requiring attention
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Expired documents and renewals due within 30 days.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search vehicle or owner..."
                    aria-label="Search renewal records"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />
                </label>

                <Link
                  to={ROUTES.documents}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:text-blue-700"
                >
                  View all <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            {documentsError && (
              <div className="m-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {documentsError}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Vehicle</th>
                    <th className="px-4 py-3.5 font-semibold">Owner</th>
                    <th className="px-4 py-3.5 font-semibold">Document</th>
                    <th className="px-4 py-3.5 font-semibold">Expiry date</th>
                    <th className="px-4 py-3.5 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                        Loading renewal records...
                      </td>
                    </tr>
                  ) : filteredRenewals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center">
                        <div className="mx-auto flex max-w-xs flex-col items-center">
                          <CheckCircle2 size={30} className="text-emerald-500" />
                          <p className="mt-3 font-semibold text-slate-800">
                            No matching renewals
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Try another search or check the Documents page.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRenewals.map((document) => {
                      const owner = getOwner(document);
                      const expiry = getExpiryInfo(document);

                      return (
                        <tr
                          key={document._id}
                          className={`transition hover:bg-slate-50/80 ${
                            expiry.days !== null && expiry.days < 0
                              ? "bg-rose-50/20"
                              : ""
                          }`}
                        >
                          <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                            {getRegistration(document)}
                          </td>

                          <td className="px-4 py-4">
                            <p className="font-medium text-slate-800">
                              {owner.name || "Unknown owner"}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {owner.phone || "—"}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {getDocumentLabel(document.documentType)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4">
                            <p
                              className={`font-medium ${
                                expiry.days !== null && expiry.days < 0
                                  ? "text-rose-700"
                                  : "text-slate-700"
                              }`}
                            >
                              {formatDate(document.expiryDate)}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {expiry.days === null
                                ? "Date unavailable"
                                : expiry.days < 0
                                  ? `${Math.abs(expiry.days)} days overdue`
                                  : expiry.days === 0
                                    ? "Due today"
                                    : `${expiry.days} days remaining`}
                            </p>
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge document={document} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing {loading ? 0 : filteredRenewals.length} of{" "}
                {renewalDocuments.length} records requiring attention
              </p>

              <Link
                to={ROUTES.documents}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
              >
                Manage documents <ArrowRight size={15} />
              </Link>
            </div>
          </section>

          {/* Document status chart */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Document status</h2>
            <p className="mt-1 text-sm text-slate-500">
              Breakdown of your document records.
            </p>

            <div className="flex flex-col items-center py-6">
              <div
                className="relative grid h-44 w-44 place-items-center rounded-full"
                style={{ background: chartBackground }}
                role="img"
                aria-label="Document status distribution"
              >
                <div className="grid h-32 w-32 place-items-center rounded-full bg-white text-center">
                  <div>
                    <p className="text-3xl font-bold text-slate-900">
                      {loading ? "—" : chartTotal}
                    </p>
                    <p className="text-xs text-slate-500">Total records</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {[
                {
                  label: "Not expired",
                  value: documentBreakdown.active,
                  color: "bg-emerald-500",
                },
                {
                  label: "Renewal pending",
                  value: documentBreakdown.pending,
                  color: "bg-amber-500",
                },
                {
                  label: "Expired",
                  value: documentBreakdown.expired,
                  color: "bg-rose-500",
                },
                {
                  label: "Date unavailable",
                  value: documentBreakdown.other,
                  color: "bg-slate-300",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    <span className="text-sm text-slate-600">{item.label}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {loading ? "—" : item.value}
                  </span>
                </div>
              ))}
            </div>

            <Link
              to={ROUTES.documents}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <Eye size={16} />
              Open document register
            </Link>
          </section>
        </div>

        {/* Quick actions */}
        <section>
          <SectionTitle
            title="Quick actions"
            description="Common tasks for your daily workflow."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Add customer",
                description: "Register a customer and record consent.",
                icon: Users,
                style: "bg-blue-50 text-blue-600",
                to: ROUTES.customers,
              },
              {
                title: "Register vehicle",
                description: "Link a vehicle to an existing customer.",
                icon: CarFront,
                style: "bg-violet-50 text-violet-600",
                to: ROUTES.vehicles,
              },
              {
                title: "Add document",
                description: "Record insurance or PUC expiry details.",
                icon: Plus,
                style: "bg-emerald-50 text-emerald-600",
                to: ROUTES.documents,
              },
              {
                title: "Renewal reminders",
                description: "Review upcoming expiry dates and statuses.",
                icon: MessageSquare,
                style: "bg-amber-50 text-amber-600",
                to: ROUTES.documents,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.title}
                  to={item.to}
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <div className={`rounded-xl p-3 ${item.style}`}>
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      {item.description}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                      Open
                      <ArrowRight
                        size={13}
                        className="transition group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Reminder service notice */}
        <section className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-blue-600 p-3 text-white shadow-sm">
                <MessageSquare size={23} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Automated renewal reminders
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                  Track upcoming renewals now. Real SMS and WhatsApp delivery
                  will be connected after the messaging provider.
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  <Clock3 size={13} />
                  Messaging integration on hold
                </span>
              </div>
            </div>

            <Link
              to={ROUTES.documents}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Review renewals <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
