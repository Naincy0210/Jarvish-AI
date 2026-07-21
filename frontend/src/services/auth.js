import api from "./api";

// Register
export async function registerUser(userData) {
  const response = await api.post("/register", userData);
  return response.data;
}

// Login
export async function loginUser(email, password) {
  const response = await api.post("/login", {
    email,
    password,
  });

  localStorage.setItem("token", response.data.access_token);

  return response.data;
}

// Logout
export function logoutUser() {
  localStorage.removeItem("token");
}

// Get Token
export function getToken() {
  return localStorage.getItem("token");
}