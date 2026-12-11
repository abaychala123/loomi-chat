
"use strict";

// =====================================
// LOOMII CHAT AUTHENTICATION HELPERS
// =====================================

// Send API requests to the server
async function apiRequest(path, options = {}) {
  const apiPath = path.startsWith("/api/")
    ? path
    : `/api${path.startsWith("/") ? path : `/${path}`}`;

  const response = await fetch(apiPath, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: "The server returned an invalid response."
  }));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

// Get the currently logged-in user
async function getCurrentUser() {
  const data = await apiRequest("/auth/me");

  if (!data.user) {
    throw new Error("User information not found.");
  }

  return data.user;
}

// Display success and error messages
function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.style.display = "block";

  element.style.color =
    type === "success" ? "#21c58b" : "#ff6677";

  element.style.background =
    type === "success" ? "#123d32" : "#421f2a";
}

// Logout the current user
async function logoutUser() {
  try {
    await apiRequest("/auth/logout", {
      method: "POST"
    });
  } catch (error) {
    console.error("Logout error:", error.message);
  }

  window.location.href = "/login.html";
}
