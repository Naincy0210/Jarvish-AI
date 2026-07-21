import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

/**
 * Shared Axios instance for Jarvish AI API calls.
 * Auth interceptors are added in Module 6.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

export async function fetchHealth() {
  const { data } = await api.get("/health");
  return data;
}

export async function fetchRoot() {
  const { data } = await api.get("/");
  return data;
}

export default api;
