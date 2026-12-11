
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");
  const message = document.getElementById("formMessage");
  const button = document.getElementById("registerBtn");

  if (!form || !message || !button) {
    console.error("Registration form elements not found.");
    return;
  }

  function showMessage(text, type = "error") {
    message.textContent = text;
    message.style.display = "block";
    message.style.color =
      type === "success" ? "#21c58b" : "#ff6677";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const full_name = document.getElementById("full_name").value.trim();
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirm_password =
      document.getElementById("confirm_password").value;

    message.style.display = "none";

    if (password !== confirm_password) {
      showMessage("Passwords do not match.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      showMessage("Password must be between 8 and 72 characters.");
      return;
    }

    button.disabled = true;
    button.textContent = "Creating account...";

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          full_name,
          username,
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Registration failed."
        );
      }

      showMessage("Account created successfully!", "success");

      button.textContent = "Account Created";

      window.location.href = data.redirect || "/chat.html";

    } catch (error) {
      console.error("Registration error:", error);
      showMessage(error.message || "Could not create account.");

      button.disabled = false;
      button.textContent = "Create Account";
    }
  });
});
