import axios from "axios";
import { store } from "../redux/store";
import { clearAuth } from "../redux/user.slice";

const fallbackBaseUrl = import.meta.env.DEV
  ? "http://localhost:8000"
  : "https://nexus-gateway-mjnt.onrender.com";


const serverUrl = (import.meta.env.VITE_SERVER_URL || fallbackBaseUrl).replace(/\/$/, "");

const api = axios.create({
  baseURL: serverUrl,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("nexus_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem("nexus_token");
      const { userData } = store.getState().user;
      if (userData && window.location.pathname !== "/login") {
        store.dispatch(clearAuth());
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;