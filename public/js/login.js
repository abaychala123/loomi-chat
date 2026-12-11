
/* =========================================
   LOOMII CHAT - LOGIN
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");

  if (!form) return;

  const loginButton = document.getElementById("loginBtn");
  const messageBox = document.getElementById("formMessage");

  function showMessage(message, type = "error") {
    if (!messageBox) {
      alert(message);
      return;
    }

    messageBox.textContent = message;
    messageBox.className = `form-message ${type}`;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email")?.value
      .trim()
      .toLowerCase();

    const password = document.getElementById("password")?.value;

    if (!email || !password) {
      showMessage("Enter your email and password.");
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    showMessage("", "");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify({ email, password })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || data.error || "Login failed.");
      }

      showMessage("Login successful!", "success");

      if (data.redirect) {
        window.location.href = data.redirect;
      } else if (data.user?.role === "admin") {
        window.location.href = "/admin.html";
      } else {
        window.location.href = "/chat.html";
      }

    } catch (error) {
      showMessage(error.message || "Unable to sign in.");
      loginButton.disabled = false;
      loginButton.textContent = "Sign In";
    }
  });
});
