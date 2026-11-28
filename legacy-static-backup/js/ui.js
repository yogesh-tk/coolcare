/* ============================================================
   CoolCare - ui.js
   Shared UI behaviour used across every page: toast messages,
   dark/light theme toggle, responsive sidebar, confirm dialogs,
   and the page loader. Keeping this in one file avoids
   duplicating the same DOM wiring in every page's script.
   ============================================================ */

/* ---------- Loading overlay ---------- */
function ccShowLoader() {
  const loader = document.getElementById("ccLoader");
  if (loader) loader.classList.add("active");
}
function ccHideLoader(delay = 350) {
  const loader = document.getElementById("ccLoader");
  if (!loader) return;
  setTimeout(() => loader.classList.remove("active"), delay);
}

/* ---------- Toast notifications ---------- */
function ccToast(message, type = "info", duration = 3200) {
  let container = document.getElementById("ccToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "ccToastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const icons = {
    success: "fa-circle-check",
    error: "fa-circle-exclamation",
    warning: "fa-triangle-exclamation",
    info: "fa-circle-info"
  };
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info}"></i>
    <span>${message}</span>
    <button class="toast-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
  `;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));

  const remove = () => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  };
  toast.querySelector(".toast-close").addEventListener("click", remove);
  setTimeout(remove, duration);
}

/* ---------- Confirm dialog (returns a Promise<boolean>) ---------- */
function ccConfirm(message, title = "Please confirm") {
  return new Promise((resolve) => {
    let modal = document.getElementById("ccConfirmModal");
    if (modal) modal.remove();

    modal = document.createElement("div");
    modal.id = "ccConfirmModal";
    modal.className = "modal-overlay show";
    modal.innerHTML = `
      <div class="modal-box confirm-box">
        <div class="modal-icon"><i class="fa-solid fa-circle-question"></i></div>
        <h3>${title}</h3>
        <p>${message}</p>
        <div class="modal-actions">
          <button class="btn btn-outline" id="ccConfirmCancel">Cancel</button>
          <button class="btn btn-danger" id="ccConfirmOk">Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const cleanup = (result) => {
      modal.classList.remove("show");
      setTimeout(() => modal.remove(), 200);
      resolve(result);
    };
    modal.querySelector("#ccConfirmOk").addEventListener("click", () => cleanup(true));
    modal.querySelector("#ccConfirmCancel").addEventListener("click", () => cleanup(false));
    modal.addEventListener("click", (e) => { if (e.target === modal) cleanup(false); });
  });
}

/* ---------- Theme (dark / light) ---------- */
function ccInitTheme() {
  const theme = getTheme();
  document.documentElement.setAttribute("data-theme", theme);
  const toggles = document.querySelectorAll(".theme-toggle");
  toggles.forEach(btn => {
    updateThemeIcon(btn, theme);
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      setTheme(next);
      updateThemeIcon(btn, next);
    });
  });
}
function updateThemeIcon(btn, theme) {
  btn.innerHTML = theme === "dark"
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
}

/* ---------- Sidebar (responsive) ---------- */
function ccInitSidebar() {
  const toggleBtn = document.getElementById("sidebarToggle");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  if (!sidebar) return;

  const open = () => { sidebar.classList.add("open"); overlay && overlay.classList.add("show"); };
  const close = () => { sidebar.classList.remove("open"); overlay && overlay.classList.remove("show"); };

  toggleBtn && toggleBtn.addEventListener("click", () => {
    sidebar.classList.contains("open") ? close() : open();
  });
  overlay && overlay.addEventListener("click", close);

  // Close sidebar after nav link click on mobile
  sidebar.querySelectorAll("a.nav-link").forEach(link => {
    link.addEventListener("click", () => { if (window.innerWidth <= 900) close(); });
  });

  // Highlight current page link
  const current = location.pathname.split("/").pop() || "dashboard.html";
  sidebar.querySelectorAll("a.nav-link").forEach(link => {
    if (link.getAttribute("href") === current) link.classList.add("active");
  });
}

/* ---------- Route guards ---------- */
function ccRequireCustomer() {
  const session = getSession();
  if (!session || session.role !== "customer") {
    window.location.href = "login.html";
    return null;
  }
  return session;
}
function ccRequireAdmin() {
  const session = getSession();
  if (!session || session.role !== "admin") {
    window.location.href = "login.html";
    return null;
  }
  return session;
}

/* ---------- Status badge helper ---------- */
function ccStatusBadge(status) {
  const map = {
    "Pending": "badge-pending",
    "Assigned": "badge-assigned",
    "In Progress": "badge-progress",
    "Completed": "badge-completed",
    "Rejected": "badge-rejected",
    "Closed": "badge-completed"
  };
  const cls = map[status] || "badge-pending";
  return `<span class="badge ${cls}">${status}</span>`;
}

/* ---------- Priority badge helper ---------- */
function ccPriorityBadge(priority) {
  const map = { "Low": "badge-low", "Medium": "badge-medium", "High": "badge-high" };
  return `<span class="badge ${map[priority] || "badge-low"}">${priority}</span>`;
}

/* ---------- Common init on every page ---------- */
document.addEventListener("DOMContentLoaded", () => {
  ccInitTheme();
  ccInitSidebar();
  ccHideLoader();

  // Wire up any logout buttons
  document.querySelectorAll(".logout-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const ok = await ccConfirm("You will need to log in again to access your account.", "Log out?");
      if (ok) {
        clearSession();
        ccToast("Logged out successfully.", "success");
        setTimeout(() => window.location.href = "login.html", 600);
      }
    });
  });
});