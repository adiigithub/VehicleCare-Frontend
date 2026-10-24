
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Phone,
  MessageSquare,
  Pencil,
  X,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Trash2,
  Filter,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../services/api";

const initialForm = {
  name: "",
  phone: "",
  smsConsent: false,
  whatsappConsent: false,
};

function ConsentBadge({ allowed }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${allowed
        ? "bg-emerald-50 text-emerald-700"
        : "bg-slate-100 text-slate-500"
        }`}
    >
      {allowed ? <CheckCircle2 size={13} /> : <X size={13} />}
      {allowed ? "Consented" : "Not recorded"}
    </span>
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

function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [consentFilter, setConsentFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingCustomer, setEditingCustomer] = useState(null);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/customers");
      const result = response.data?.data ?? response.data;

      const list = Array.isArray(result)
        ? result
        : Array.isArray(result?.customers)
          ? result.customers
          : [];

      setCustomers(list);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch = `${customer.name || ""} ${customer.phone || ""
        }`
        .toLowerCase()
        .includes(query);

      const matchesConsent =
        consentFilter === "all" ||
        (consentFilter === "sms" && customer.smsConsent === true) ||
        (consentFilter === "whatsapp" &&
          customer.whatsappConsent === true) ||
        (consentFilter === "none" &&
          customer.smsConsent !== true &&
          customer.whatsappConsent !== true);

      return matchesSearch && matchesConsent;
    });
  }, [customers, search, consentFilter]);

  const smsConsentCount = customers.filter(
    (customer) => customer.smsConsent === true
  ).length;

  const whatsappConsentCount = customers.filter(
    (customer) => customer.whatsappConsent === true
  ).length;

  function resetForm() {
    setForm(initialForm);
    setEditingCustomer(null);
    setShowForm(false);
  }

  function openAddForm() {
    setForm(initialForm);
    setEditingCustomer(null);
    setShowForm(true);
  }

  function handleEdit(customer) {
    setEditingCustomer(customer);

    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      smsConsent: customer.smsConsent === true,
      whatsappConsent: customer.whatsappConsent === true,
    });

    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value, checked, type } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleDelete(customer) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/customers/${customer._id}`);
      toast.success("Customer deleted successfully!");
      await fetchCustomers();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to delete customer."
      );
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const name = form.name.trim();
    const phone = form.phone.trim();

    if (!name) {
      toast.error("Enter the customer's name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      toast.error("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    const payload = {
      name,
      phone,
      smsConsent: form.smsConsent,
      whatsappConsent: form.whatsappConsent,
    };

    try {
      setSaving(true);

      if (editingCustomer) {
        await api.patch(
          `/customers/${editingCustomer._id}`,
          payload
        );
        toast.success("Customer updated successfully!");
      } else {
        await api.post("/customers", payload);
        toast.success("Customer added successfully!");
      }

      resetForm();
      await fetchCustomers();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        (editingCustomer
          ? "Failed to update customer."
          : "Failed to add customer.")
      );
    } finally {
      setSaving(false);
    }
  }



  return (
    <main className="min-h-screen bg-[#f4f7fc] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">
        {/* Page header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-blue-600 p-3.5 text-white shadow-lg shadow-blue-200">
              <Users size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Customers
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage customer profiles and communication preferences.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">


            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <UserPlus size={18} />
              Add Customer
            </button>
          </div>
        </header>

        {/* Statistics */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Customer overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Customer records and reminder consent at a glance.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total Customers"
              value={loading ? "—" : customers.length.toLocaleString("en-IN")}
              description="Registered customer records"
              icon={Users}
              iconStyle="bg-blue-50 text-blue-600"
            />

            <StatCard
              label="SMS Consent"
              value={loading ? "—" : smsConsentCount.toLocaleString("en-IN")}
              description="Customers who agreed to SMS reminders"
              icon={MessageSquare}
              iconStyle="bg-emerald-50 text-emerald-600"
            />

            <StatCard
              label="WhatsApp Consent"
              value={
                loading ? "—" : whatsappConsentCount.toLocaleString("en-IN")
              }
              description="Customers who agreed to WhatsApp reminders"
              icon={ShieldCheck}
              iconStyle="bg-violet-50 text-violet-600"
            />
          </div>
        </section>

        {/* Customer directory */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Customer directory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search, review, and update customer information.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative flex-1 sm:w-64 sm:flex-none">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or phone..."
                  aria-label="Search customers by name or phone"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </label>

              <label className="relative">
                <Filter
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={consentFilter}
                  onChange={(event) => setConsentFilter(event.target.value)}
                  aria-label="Filter customers by consent"
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-8 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100 sm:w-48"
                >
                  <option value="all">All customers</option>
                  <option value="sms">SMS consent</option>
                  <option value="whatsapp">WhatsApp consent</option>
                  <option value="none">No consent recorded</option>
                </select>
              </label>

              <button
                type="button"
                onClick={fetchCustomers}
                disabled={loading}
                aria-label="Refresh customers"
                title="Refresh customers"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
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
                <p className="font-semibold">Unable to load customers</p>
                <p className="mt-1">{error}</p>
              </div>
              <button
                type="button"
                onClick={fetchCustomers}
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
                Loading customer records...
              </p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
                <Users size={27} />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {search || consentFilter !== "all"
                  ? "No matching customers"
                  : "No customers yet"}
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                {search || consentFilter !== "all"
                  ? "Try changing your search or consent filter."
                  : "Add your first customer to start managing vehicle records."}
              </p>

              {!search && consentFilter === "all" && (
                <button
                  type="button"
                  onClick={openAddForm}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <UserPlus size={17} />
                  Add your first customer
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop directory */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Customer</th>
                      <th className="px-4 py-4 font-semibold">Phone</th>
                      <th className="px-4 py-4 font-semibold">SMS consent</th>
                      <th className="px-4 py-4 font-semibold">WhatsApp consent</th>
                      <th className="px-4 py-4 font-semibold">Registered</th>
                      <th className="px-5 py-4 text-right font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredCustomers.map((customer) => (
                      <tr
                        key={customer._id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 font-bold text-blue-700">
                              {(customer.name || "?")
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">
                                {customer.name || "Unnamed customer"}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                Customer record
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <span className="inline-flex items-center gap-2 text-slate-600">
                            <Phone size={15} className="text-slate-400" />
                            {customer.phone || "—"}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <ConsentBadge allowed={customer.smsConsent === true} />
                        </td>

                        <td className="px-4 py-4">
                          <ConsentBadge
                            allowed={customer.whatsappConsent === true}
                          />
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                          {formatDate(customer.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleEdit(customer)}
                            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                          >
                            <Pencil size={15} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(customer)}
                            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>

                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile customer cards */}
              <div className="space-y-3 p-4 md:hidden">
                {filteredCustomers.map((customer) => (
                  <article
                    key={customer._id}
                    className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200"
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 font-bold text-blue-700">
                        {(customer.name || "?")
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-slate-900">
                          {customer.name || "Unnamed customer"}
                        </h3>
                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                          <Phone size={14} />
                          {customer.phone || "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Registered: {formatDate(customer.createdAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEdit(customer)}
                        aria-label={`Edit ${customer.name || "customer"}`}
                        className="rounded-xl border border-blue-200 p-2.5 text-blue-700 hover:bg-blue-50"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(customer)}
                        aria-label={`Delete ${customer.name}`}
                        className="rounded-xl border border-rose-200 p-2.5 text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <ConsentBadge allowed={customer.smsConsent === true} />
                      <ConsentBadge
                        allowed={customer.whatsappConsent === true}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-slate-500">
              Showing {loading ? 0 : filteredCustomers.length} of{" "}
              {loading ? "—" : customers.length} customers
            </p>
            <p className="text-xs text-slate-400">
              Customer information is available to authorized administrators.
            </p>
          </div>
        </section>

        {/* Add/edit customer modal */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !saving
              ) {
                resetForm();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="customer-form-title"
              className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-slate-100 p-6 sm:p-7">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    {editingCustomer ? (
                      <Pencil size={21} />
                    ) : (
                      <UserPlus size={21} />
                    )}
                  </div>

                  <div>
                    <h2
                      id="customer-form-title"
                      className="text-xl font-bold text-slate-900"
                    >
                      {editingCustomer ? "Edit customer" : "Add customer"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {editingCustomer
                        ? "Update customer details and consent."
                        : "Enter the customer's details below."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={resetForm}
                  aria-label="Close customer form"
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Customer name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="customer-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Enter full name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Mobile number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="customer-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    maxLength={10}
                    pattern="[6-9][0-9]{9}"
                    title="Enter a valid 10-digit Indian mobile number."
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                  <p className="mt-2 text-xs text-slate-400">
                    Enter the mobile number without the +91 country code.
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Communication consent
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Record consent only after the customer has agreed to receive
                    the relevant reminders.
                  </p>
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-blue-50/30">
                  <input
                    name="smsConsent"
                    type="checkbox"
                    checked={form.smsConsent}
                    onChange={handleChange}
                    className="mt-1 size-4 shrink-0 accent-blue-600"
                  />
                  <span className="flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <MessageSquare size={16} className="text-blue-600" />
                      SMS reminders
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Customer has agreed to receive SMS reminders.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30">
                  <input
                    name="whatsappConsent"
                    type="checkbox"
                    checked={form.whatsappConsent}
                    onChange={handleChange}
                    className="mt-1 size-4 shrink-0 accent-emerald-600"
                  />
                  <span className="flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <MessageSquare size={16} className="text-emerald-600" />
                      WhatsApp reminders
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Customer has agreed to receive WhatsApp reminders.
                    </span>
                  </span>
                </label>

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
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingCustomer
                        ? "Save Changes"
                        : "Add Customer"}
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
