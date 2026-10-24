
import axios from "axios";
//"http://localhost:3000/api"


const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://vehicle-care-backend.vercel.app/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Attach JWT to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("adminToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired or invalid admin sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isLoginRequest = requestUrl.includes("/auth/login");
    const isAdminSession = Boolean(
      localStorage.getItem("adminToken")
    );

    if (
      status === 401 &&
      isAdminSession &&
      !isLoginRequest
    ) {
      localStorage.removeItem("adminToken");

      if (window.location.pathname !== "/login") {
        window.location.replace("/login?session=expired");
      }
    }

    return Promise.reject(error);
  }
);

export default api;
