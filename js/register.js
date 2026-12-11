
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");

  if (!form) return;

  const submitButton = document.getElementById("registerBtn");
  const messageBox = document.getElementById("formMessage");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fullName = document.getElementById("full_name").value.trim();
    const username = document.getElementById("username").value
      .trim()
      .toLowerCase();
    const email = document.getElementById("email").value
      .trim()
      .toLowerCase();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirm_password").value;

    if (fullName.length < 2) {
      return showMessage(messageBox, "Enter your full name.");
    }

    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      return showMessage(
        messageBox,
        "Username must contain 3–30 letters, numbers or underscores."
      );
    }

    if (password.length < 8 || password.length > 72) {
      return showMessage(
        messageBox,
        "Password must contain between 8 and 72 characters."
      );
    }

    if (password !== confirmPassword) {
      return showMessage(messageBox, "Passwords do not match.");
    }

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    messageBox.className = "form-message";
    messageBox.textContent = "";

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          full_name: fullName,
          username,
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      showMessage(
        messageBox,
        "Account created successfully. Redirecting to your chat...",
        "success"
      );

      window.location.href = data.redirect || "/chat.html";

    } catch (error) {
      showMessage(messageBox, error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Create Account";
    }
  });
});
