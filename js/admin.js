

document.addEventListener("DOMContentLoaded", async () => {
  const adminName = document.getElementById("adminName");
  const adminLogoutButton = document.getElementById("adminLogoutBtn");
  const adminMessage = document.getElementById("adminMessage");

  const tableBody = document.getElementById("adminUsersTable");
  const searchInput = document.getElementById("adminUserSearch");
  const statusFilter = document.getElementById("userStatusFilter");

  const previousButton = document.getElementById("previousPageBtn");
  const nextButton = document.getElementById("nextPageBtn");
  const pageInfo = document.getElementById("pageInfo");

  let currentPage = 1;
  const limit = 10;
  let search = "";
  let status = "";

  adminLogoutButton?.addEventListener("click", logoutUser);

  document.getElementById("currentYear").textContent =
    new Date().getFullYear();

  // Check administrator account
  try {
    const user = await getCurrentUser();

    if (user.role !== "admin") {
      window.location.href = "/chat.html";
      return;
    }

    adminName.textContent = user.full_name;

  } catch (error) {
    window.location.href = "/login.html";
    return;
  }

  // Load dashboard statistics
  async function loadStats() {
    try {
      const data = await apiRequest("/admin/stats");
      const stats = data.stats;

      document.getElementById("totalUsers").textContent =
        stats.total_users ?? 0;

      document.getElementById("totalStudents").textContent =
        stats.total_students ?? 0;

      document.getElementById("totalAdmins").textContent =
        stats.total_admins ?? 0;

      document.getElementById("activeUsers").textContent =
        stats.active_users ?? 0;

      document.getElementById("suspendedUsers").textContent =
        stats.suspended_users ?? 0;

      document.getElementById("totalMessages").textContent =
        stats.total_messages ?? 0;

      document.getElementById("totalGroups").textContent =
        stats.total_groups ?? 0;

      document.getElementById("totalChannels").textContent =
        stats.total_channels ?? 0;

    } catch (error) {
      showMessage(adminMessage, error.message);
    }
  }

  // Load users
  async function loadUsers() {
    tableBody.innerHTML = `
      <tr><td colspan="6">Loading users...</td></tr>
    `;

    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit,
        search,
        status
      });

      const data = await apiRequest(`/admin/users?${params}`);

      renderUsers(data.users || []);

      const totalPages = data.pagination?.total_pages || 1;

      pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

      previousButton.disabled = currentPage <= 1;
      nextButton.disabled = currentPage >= totalPages;

    } catch (error) {
      tableBody.innerHTML = `
        <tr><td colspan="6">Unable to load users.</td></tr>
      `;

      showMessage(adminMessage, error.message);
    }
  }

  // Render user table safely
  function renderUsers(users) {
    tableBody.innerHTML = "";

    if (!users.length) {
      tableBody.innerHTML = `
        <tr><td colspan="6">No users found.</td></tr>
      `;
      return;
    }

    users.forEach(user => {
      const row = document.createElement("tr");

      const joinedDate = user.created_at
        ? new Date(user.created_at).toLocaleDateString()
        : "Unknown";

      const values = [
        user.full_name,
        user.email,
        user.role,
        user.status,
        joinedDate
      ];

      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value ?? "-";
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");

      if (user.role === "student" && user.status === "active") {
        const suspendButton = document.createElement("button");

        suspendButton.textContent = "Suspend";
        suspendButton.className = "danger-button";

        suspendButton.addEventListener("click", () => {
          updateUser(user.id, "suspend");
        });

        actionCell.appendChild(suspendButton);

      } else if (
        user.role === "student" &&
        user.status === "suspended"
      ) {
        const activateButton = document.createElement("button");

        activateButton.textContent = "Activate";
        activateButton.className = "success-button";

        activateButton.addEventListener("click", () => {
          updateUser(user.id, "activate");
        });

        actionCell.appendChild(activateButton);

      } else {
        actionCell.textContent = "No action";
      }

      row.appendChild(actionCell);
      tableBody.appendChild(row);
    });
  }

  // Suspend or activate a user
  async function updateUser(userId, action) {
    const confirmed = window.confirm(
      `Are you sure you want to ${action} this account?`
    );

    if (!confirmed) return;

    try {
      const data = await apiRequest(
        `/admin/users/${encodeURIComponent(userId)}/${action}`,
        { method: "PATCH" }
      );

      showMessage(
        adminMessage,
        data.message || `User ${action}d successfully.`,
        "success"
      );

      await loadStats();
      await loadUsers();

    } catch (error) {
      showMessage(adminMessage, error.message);
    }
  }

  // Search users
  let searchTimer;

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
      search = searchInput.value.trim();
      currentPage = 1;
      loadUsers();
    }, 350);
  });

  // Filter users
  statusFilter.addEventListener("change", () => {
    status = statusFilter.value;
    currentPage = 1;
    loadUsers();
  });

  // Pagination
  previousButton.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      loadUsers();
    }
  });

  nextButton.addEventListener("click", () => {
    currentPage++;
    loadUsers();
  });

  await Promise.all([
    loadStats(),
    loadUsers()
  ]);
});
