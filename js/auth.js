
const API_BASE = "/api";

async function apiRequest(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    credentials: "same-origin",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({
    success: false,
    message: "The server returned an invalid response."
  }));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

async function getCurrentUser() {
  const data = await apiRequest("/auth/me");
  return data.user;
}

async function logoutUser() {
  try {
    await apiRequest("/auth/logout", {
      method: "POST"
    });
  } finally {
    window.location.href = "/login.html";
  }
}

function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.className = `form-message ${type}`;
}

function getInitials(name) {
  return String(name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join("");
}
