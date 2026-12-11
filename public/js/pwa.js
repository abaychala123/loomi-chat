

"use strict";

let deferredInstallPrompt = null;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js");
      console.log("LOOMII CHAT service worker registered.");
    } catch (error) {
      console.error("Service worker registration failed:", error);
    }
  });
}

// Save the browser installation event.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;

  const installButton = document.getElementById("installAppBtn");

  if (installButton) {
    installButton.style.display = "inline-block";
  }
});

// Install button action.
async function installLOOMII() {
  if (!deferredInstallPrompt) {
    alert("Installation is not available yet. Try using Chrome and check the browser menu.");
    return;
  }

  deferredInstallPrompt.prompt();

  const choice = await deferredInstallPrompt.userChoice;
  console.log("Installation choice:", choice.outcome);

  deferredInstallPrompt = null;

  const installButton = document.getElementById("installAppBtn");
  if (installButton) {
    installButton.style.display = "none";
  }
}

window.addEventListener("appinstalled", () => {
  console.log("LOOMII CHAT installed successfully.");
});
