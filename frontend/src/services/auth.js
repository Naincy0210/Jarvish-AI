import api from "./api";

/** Register a new account via POST /register */
export async function registerUser(userData) {
  const response = await api.post("/register", userData);
  return response.data;
}

/** Login via POST /login and persist JWT in localStorage */
export async function loginUser(email, password) {
  const response = await api.post("/login", {
    email,
    password,
  });

  localStorage.setItem("token", response.data.access_token);

  return response.data;
}

/** Revoke JWT on the server (best-effort) and clear local token */
export async function logoutUser() {
  try {
    if (localStorage.getItem("token")) {
      await api.post("/logout");
    }
  } catch {
    // Still clear local session even if revoke fails (expired token, etc.)
  } finally {
    localStorage.removeItem("token");
  }
}

/** Read stored JWT */
export function getToken() {
  return localStorage.getItem("token");
}

/** Fetch current user profile via GET /profile */
export async function fetchProfile() {
  const response = await api.get("/profile");
  return response.data;
}
