
document.addEventListener("DOMContentLoaded", async () => {
  const currentUserName = document.getElementById("currentUserName");
  const currentUserAvatar = document.getElementById("currentUserAvatar");
  const logoutButton = document.getElementById("logoutBtn");
  const searchInput = document.getElementById("userSearch");
  const searchResults = document.getElementById("searchResults");
  const statusElement = document.getElementById("chatMessageStatus");

  let currentUser = null;
  let searchTimer = null;

  // Logout
  logoutButton?.addEventListener("click", logoutUser);

  // Load current user
  try {
    currentUser = await getCurrentUser();

    if (currentUser.role === "admin") {
      window.location.href = "/admin.html";
      return;
    }

    currentUserName.textContent = currentUser.full_name;
    currentUserAvatar.textContent = getInitials(currentUser.full_name);

    if (currentUser.avatar_url) {
      currentUserAvatar.style.backgroundImage =
        `url("${currentUser.avatar_url}")`;
      currentUserAvatar.style.backgroundSize = "cover";
      currentUserAvatar.textContent = "";
    }

  } catch (error) {
    window.location.href = "/login.html";
    return;
  }

  // Search users
  searchInput?.addEventListener("input", () => {
    clearTimeout(searchTimer);

    const query = searchInput.value.trim();

    if (query.length < 2) {
      searchResults.innerHTML = "";
      return;
    }

    searchTimer = setTimeout(() => {
      searchUsers(query);
    }, 350);
  });

  async function searchUsers(query) {
    try {
      const data = await apiRequest(
        `/users/search?q=${encodeURIComponent(query)}`
      );

      renderSearchResults(data.users || []);

    } catch (error) {
      searchResults.textContent = error.message;
    }
  }

  function renderSearchResults(users) {
    searchResults.innerHTML = "";

    if (!users.length) {
      searchResults.textContent = "No users found.";
      return;
    }

    users.forEach(user => {
      const item = document.createElement("button");

      item.type = "button";
      item.className = "search-result-item";

      const avatar = document.createElement("span");
      avatar.className = "avatar";
      avatar.textContent = getInitials(user.full_name);

      const details = document.createElement("span");
      details.className = "search-result-details";

      const name = document.createElement("strong");
      name.textContent = user.full_name;

      const username = document.createElement("small");
      username.textContent = `@${user.username}`;

      details.append(name, username);
      item.append(avatar, details);

      item.addEventListener("click", () => {
        statusElement.textContent =
          `Selected ${user.full_name}. Conversation service is being connected.`;
      });

      searchResults.appendChild(item);
    });
  }

  // New chat button
  document.getElementById("newChatBtn")?.addEventListener("click", () => {
    searchInput?.focus();

    statusElement.textContent =
      "Search for a person to start a conversation.";
  });

  // Message form is not connected yet
  document.getElementById("messageForm")?.addEventListener(
    "submit",
    event => {
      event.preventDefault();

      statusElement.textContent =
        "Messaging service is not connected yet.";
    }
  );

  // Attachment button
  document.getElementById("attachBtn")?.addEventListener("click", () => {
    statusElement.textContent =
      "File sharing will be enabled when messaging is connected.";
  });

});
