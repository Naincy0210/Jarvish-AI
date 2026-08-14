import api from "./api";

/** Register a new account via POST /api/auth/register */
export async function registerUser(userData) {
  const response = await api.post("/api/auth/register", userData);
  localStorage.setItem("jarvish_token", response.data.access_token);
  return response.data;
}

/** Login via POST /api/auth/login and persist JWT in localStorage */
export async function loginUser(email, password) {
  const response = await api.post("/api/auth/login", {
    email,
    password,
  }, {
    headers: { "Content-Type": "application/json" }
  });

  localStorage.setItem("jarvish_token", response.data.access_token);

  return response.data;
}

/** Request a password reset email for the given account */
export async function forgotPassword(email) {
  const { data } = await api.post("/api/auth/forgot-password", { email });
  return data;
}

/** Reset password using a password reset token */
export async function resetPassword(token, password) {
  const { data } = await api.post("/api/auth/reset-password", {
    token,
    password,
  });
  return data;
}

/** Revoke JWT on the server (best-effort) and clear local token */
export async function logoutUser() {
  try {
    if (localStorage.getItem("jarvish_token")) {
      await api.post("/api/auth/logout");
    }
  } catch {
    // Still clear local session even if revoke fails (expired token, etc.)
  } finally {
    localStorage.removeItem("jarvish_token");
  }
}

/** Read stored JWT */
export function getToken() {
  return localStorage.getItem("jarvish_token");
}

/** Fetch current user profile via GET /api/auth/profile or /me */
export async function fetchProfile() {
  const response = await api.get("/api/auth/profile");
  return response.data;
}
