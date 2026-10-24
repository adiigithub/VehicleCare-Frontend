
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  NavLink,
} from "react-router-dom";

import { Toaster, toast } from "react-hot-toast";
import { LogOut, Menu, X,LayoutDashboard,
  Users,
  CarFront,
  FileText, } from "lucide-react";
import { useState, useEffect } from "react";

import CustomerPortal from "./pages/CustomerPortal";
import AdminDashboard from "./pages/AdminDashboard";
import CustomerManagement from "./pages/CustomerManagement";
import VehicleManagement from "./pages/VehicleManagement";
import DocumentManagement from "./pages/DocumentManagement";
import AdminNavigation from "./components/AdminNavigation";
import AdminLogin from "./pages/AdminLogin";

// Protect admin pages
function ProtectedRoute({ children }) {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Responsive admin layout
function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  function handleLogout() {
    localStorage.removeItem("adminToken");
    setMobileMenuOpen(false);
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc]">
      {/* Desktop navigation */}
      <div className="hidden md:block">
        <AdminNavigation />
      </div>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm md:hidden">
        <button
          type="button"
          onClick={() => navigate("/admin")}
          className="flex min-w-0 items-center gap-2"
          aria-label="Go to dashboard"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white">
            AVC
          </span>
          <span className="truncate text-lg font-bold text-slate-900">
           Agrahari VehicleCare
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50"
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      
{/* Mobile navigation drawer */}
{mobileMenuOpen && (
  <div className="fixed inset-0 z-50 md:hidden">
    <button
      type="button"
      aria-label="Close navigation menu"
      onClick={() => setMobileMenuOpen(false)}
      className="absolute inset-0 h-full w-full bg-slate-950/40"
    />

    <aside className="absolute inset-y-0 right-0 flex w-[min(85vw,320px)] flex-col overflow-y-auto bg-white shadow-2xl">
      {/* Drawer header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
             Agrahari VehicleCare
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Admin navigation
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close menu"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      {/* Vertical navigation — no duplicate desktop component */}
      <nav className="flex-1 space-y-1 px-3 py-5">
        {[
          {
            label: "Dashboard",
            path: "/admin",
            icon: LayoutDashboard,
          },
          {
            label: "Customers",
            path: "/admin/customers",
            icon: Users,
          },
          {
            label: "Vehicles",
            path: "/admin/vehicles",
            icon: CarFront,
          },
          {
            label: "Documents",
            path: "/admin/documents",
            icon: FileText,
          },
        ].map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/admin"}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
              }`
            }
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout pinned to bottom */}
      <div className="mt-auto border-t border-slate-200 p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </aside>
  </div>
)}


      {/* Desktop logout bar */}
      <div className="hidden justify-end px-6 py-3 md:flex lg:px-8">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>

      {/* Responsive page content */}
      <div className="min-w-0 pb-6">
        {children}
      </div>
    </div>
  );
}

function AdminPage({ children }) {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "12px",
            fontSize: "14px",
            maxWidth: "calc(100vw - 32px)",
          },
        }}
      />

      <Routes>
        {/* Public customer portal */}
        <Route path="/portal/:token" element={<CustomerPortal />} />

        {/* Admin login */}
        <Route path="/login" element={<AdminLogin />} />

        {/* Protected admin pages */}
        <Route
          path="/admin"
          element={
            <AdminPage>
              <AdminDashboard />
            </AdminPage>
          }
        />

        <Route
          path="/admin/customers"
          element={
            <AdminPage>
              <CustomerManagement />
            </AdminPage>
          }
        />

        <Route
          path="/admin/vehicles"
          element={
            <AdminPage>
              <VehicleManagement />
            </AdminPage>
          }
        />

        <Route
          path="/admin/documents"
          element={
            <AdminPage>
              <DocumentManagement />
            </AdminPage>
          }
        />

        {/* Redirect unknown URLs */}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
