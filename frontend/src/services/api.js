import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:8000" : "");

const api = axios.create({
  baseURL: baseURL,

  headers: {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },

  withCredentials: true,
  withXSRFToken: true,
});

export default api;
