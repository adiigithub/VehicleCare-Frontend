
import { useNavigate } from "react-router-dom";
import { LockKeyhole, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import api from "../services/api";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

useEffect(() => {
  const params = new URLSearchParams(window.location.search);

  if (params.get("session") === "expired") {
    toast.error("Your session expired. Please log in again.");
    window.history.replaceState({}, "", "/login");
  }
}, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        username,
        password,
      });

      localStorage.setItem("adminToken", response.data.token);

      toast.success("Login successful");
      navigate("/admin", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to log in"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <section className="w-full max-w-md rounded-3xl bg-slate-100 p-8 shadow-[10px_10px_25px_#cbd5e1,-10px_-10px_25px_#ffffff]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 shadow-[5px_5px_12px_#cbd5e1,-5px_-5px_12px_#ffffff]">
            <LockKeyhole className="h-7 w-7 text-blue-600" />
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Vehicle Care
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to your admin dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Username
            </label>
            <div className="flex items-center gap-3 rounded-xl bg-slate-100 px-4 shadow-inner">
              <UserRound className="h-5 w-5 text-slate-400" />
              <input
                className="w-full bg-transparent py-3 outline-none"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter username"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              type="password"
              className="w-full rounded-xl bg-slate-100 px-4 py-3 shadow-inner outline-none focus:ring-2 focus:ring-blue-400"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </section>
    </main>
  );
}
