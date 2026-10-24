
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CarFront,
  FileText,
} from "lucide-react";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/vehicles", label: "Vehicles", icon: CarFront },
  { to: "/admin/documents", label: "Documents", icon: FileText },
];

export default function AdminNavigation() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-blue-600 p-2 text-white">
            <CarFront size={21} />
          </div>
          <span className="text-lg font-bold text-slate-800">
            Agrahari VehicleCare
          </span>
          <span className="ml-auto rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Admin
          </span>
        </div>

        <nav className="flex gap-2 overflow-x-auto pb-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
