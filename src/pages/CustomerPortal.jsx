
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  CarFront,
  ShieldCheck,
  FileCheck2,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ArrowRight,
  Phone,
  ShieldAlert,
} from "lucide-react";
import api from "../services/api";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getExpiryStatus(value) {
  if (!value) {
    return {
      label: "Date unavailable",
      detail: "Contact the shop to update this record.",
      style: "bg-slate-100 text-slate-600",
      icon: AlertCircle,
    };
  }

  const expiry = new Date(value);

  if (Number.isNaN(expiry.getTime())) {
    return {
      label: "Date unavailable",
      detail: "Contact the shop to update this record.",
      style: "bg-slate-100 text-slate-600",
      icon: AlertCircle,
    };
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

  if (days < 0) {
    return {
      label: "Expired",
      detail: `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago.`,
      style: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
      icon: ShieldAlert,
    };
  }

  if (days === 0) {
    return {
      label: "Expires today",
      detail: "Please contact the shop about renewal today.",
      style: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      icon: Clock3,
    };
  }

  if (days <= 30) {
    return {
      label: `Expires in ${days} day${days === 1 ? "" : "s"}`,
      detail: "Your expiry date is approaching. Plan your renewal.",
      style: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      icon: Clock3,
    };
  }

  return {
    label: "Active",
    detail: `${days} days remaining until expiry.`,
    style: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    icon: CheckCircle2,
  };
}

function DocumentCard({ document }) {
  const isInsurance = document.documentType === "insurance";
  const Icon = isInsurance ? ShieldCheck : FileCheck2;
  const status = getExpiryStatus(document.expiryDate);
  const StatusIcon = status.icon;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-blue-200 hover:shadow-md sm:p-5">
      <div className="flex items-start gap-3">
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            isInsurance
              ? "bg-blue-50 text-blue-700"
              : "bg-violet-50 text-violet-700"
          }`}
        >
          <Icon size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-semibold leading-5 text-slate-900">
            {isInsurance ? "Vehicle Insurance" : "Pollution Certificate"}
          </h4>
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
            {isInsurance ? "Insurance policy" : "PUC certificate"}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-3.5">
        <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <CalendarDays size={14} />
          Expiry date
        </p>
        <p className="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
          {formatDate(document.expiryDate)}
        </p>
      </div>

      <div className="mt-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.style}`}
        >
          <StatusIcon size={14} />
          {status.label}
        </span>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          {status.detail}
        </p>
      </div>
    </article>
  );
}

export default function CustomerPortal() {
  const { token } = useParams();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadPortal() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/portal/${encodeURIComponent(token)}`,
          { signal: controller.signal }
        );

        const result = response.data?.data ?? response.data;

        if (!result || !Array.isArray(result.vehicles)) {
          throw new Error("The server returned an unexpected response.");
        }

        setCustomer(result);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        if (err.response?.status === 404) {
          setError(
            "This link is invalid or has expired. Please contact the shop for a new link."
          );
        } else if (err.code === "ECONNABORTED" || !err.response) {
          setError("We couldn't connect to the server. Please try again.");
        } else {
          setError(
            err.response?.data?.message ||
              "Unable to load your vehicle details."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (token) {
      loadPortal();
    } else {
      setError("The portal link is missing its token.");
      setLoading(false);
    }

    return () => controller.abort();
  }, [token]);

  const totalDocuments =
    customer?.vehicles?.reduce(
      (total, vehicle) => total + (vehicle.documents?.length || 0),
      0
    ) || 0;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Top navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200">
              <CarFront size={25} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                VehicleCare
              </h1>
              <p className="text-xs text-slate-500">
                Vehicle document portal
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:flex">
            <ShieldCheck size={15} />
            Secure, read-only access
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        {/* Loading state */}
        {loading && (
          <section className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <RefreshCw size={27} className="animate-spin" />
            </div>
            <h2 className="mt-5 text-lg font-bold text-slate-900">
              Loading your details
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Please wait while we retrieve your vehicle records.
            </p>
          </section>
        )}

        {/* Error state */}
        {!loading && error && (
          <section className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm sm:px-10">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle size={34} />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-900">
              Unable to open your portal
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              {error}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </section>
        )}

        {/* Portal content */}
        {!loading && !error && customer && (
          <>
            {/* Welcome banner */}
           
<section className="rounded-2xl bg-blue-600 p-5 text-white sm:p-6">
  <p className="text-xs font-medium text-blue-100">WELCOME BACK</p>

  <h2 className="mt-1 text-2xl font-bold">
    {customer.customerName || "Vehicle owner"}
  </h2>

  <p className="mt-1 text-sm text-blue-100">
    Your vehicle documents and expiry dates.
  </p>

  <div className="mt-4 flex flex-wrap gap-3">
    <div className="rounded-xl bg-white/15 px-4 py-3">
      <p className="text-xs text-blue-100">Vehicles</p>
      <p className="mt-1 text-xl font-bold">{customer.vehicles.length}</p>
    </div>

    <div className="rounded-xl bg-white/15 px-4 py-3">
      <p className="text-xs text-blue-100">Documents</p>
      <p className="mt-1 text-xl font-bold">{totalDocuments}</p>
    </div>
  </div>
</section>


            {/* Vehicle list heading */}
            <section className="mt-9 sm:mt-11">
              <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                    Your records
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    Your vehicles
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Review the documents linked to each vehicle.
                  </p>
                </div>

                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600">
                  <CarFront size={16} className="text-blue-600" />
                  {customer.vehicles.length}{" "}
                  {customer.vehicles.length === 1 ? "vehicle" : "vehicles"}
                </span>
              </div>

              {customer.vehicles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
                  <CarFront
                    size={35}
                    className="mx-auto text-slate-400"
                  />
                  <h3 className="mt-4 font-semibold text-slate-900">
                    No vehicles registered
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    There are no vehicles linked to this customer yet. Please
                    contact the shop if you believe this is incorrect.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {customer.vehicles.map((vehicle, index) => (
                    <article
                      key={
                        vehicle._id ||
                        vehicle.id ||
                        vehicle.registrationNumber ||
                        index
                      }
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                    >
                      {/* Vehicle header */}
                      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700">
                            <CarFront size={25} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                              Registration number
                            </p>
                            <h3 className="mt-1 break-words text-lg font-bold uppercase tracking-wide text-slate-900 sm:text-xl">
                              {vehicle.registrationNumber ||
                                "Registration unavailable"}
                            </h3>
                            <p className="mt-1 text-sm capitalize text-slate-500">
                              {(vehicle.vehicleType ||
                                "Vehicle type unavailable"
                              ).replaceAll("-", " ")}
                            </p>
                          </div>
                        </div>

                        <div className="flex w-fit items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500">
                          <ShieldCheck size={15} className="text-emerald-600" />
                          Vehicle record
                        </div>
                      </div>

                      {/* Documents */}
                      <div className="p-5 sm:p-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h4 className="text-sm font-bold text-slate-800">
                            Insurance & PUC documents
                          </h4>
                          <span className="text-xs text-slate-400">
                            {vehicle.documents?.length || 0} records
                          </span>
                        </div>

                        {vehicle.documents?.length > 0 ? (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {vehicle.documents.map((document, docIndex) => (
                              <DocumentCard
                                key={
                                  document._id ||
                                  document.id ||
                                  document.documentType ||
                                  docIndex
                                }
                                document={document}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                            <FileCheck2
                              size={26}
                              className="mx-auto text-slate-400"
                            />
                            <p className="mt-3 text-sm font-medium text-slate-700">
                              No documents available
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              Contact the shop if you need your insurance or
                              PUC record added.
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Help and footer */}
            <section className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">
                  <Phone size={19} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Need to renew a document?
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    Contact the shop to confirm renewal requirements or correct
                    any vehicle details.
                  </p>
                </div>
              </div>
              <ArrowRight
                size={20}
                className="mt-3 hidden shrink-0 text-blue-600 sm:block"
              />
            </section>

            <footer className="pb-3 pt-8 text-center">
              <p className="text-sm font-semibold text-slate-600">
                VehicleCare
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Your vehicle documents, in one place.
              </p>
              <p className="mt-2 text-xs text-slate-400">
                This link provides read-only access to your vehicle details.
              </p>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
