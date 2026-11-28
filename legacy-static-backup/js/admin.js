/* ============================================================
   CoolCare - admin.js
   Powers the entire admin panel: overview stats, customer
   management, service request workflow (accept/reject/assign/
   status/next-service), complaint handling, notifications and
   simple reports. admin.html is a single page with tab-style
   sections toggled by this script.
   ============================================================ */

let adminState = {
  custSearch: "",
  svcSearch: "",
  svcStatusFilter: "All",
  svcPage: 1,
  cmpFilter: "All"
};

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireAdmin();
  if (!session) return;

  initTabs();
  renderOverview();
  renderNotifications();
  renderCustomers();
  renderServiceRequests();
  renderComplaints();
  renderReports();
  wireSearchAndFilters();
});

/* ---------- Tab switching ---------- */
function initTabs() {
  const tabs = document.querySelectorAll(".admin-tab");
  const panels = document.querySelectorAll(".admin-panel");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      panels.forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(tab.dataset.target).classList.add("active");
      if (window.innerWidth <= 900) document.getElementById("sidebar")?.classList.remove("open");
    });
  });
}

/* ---------- Overview cards ---------- */
function renderOverview() {
  const customers = getCustomers();
  const services = getServices();
  const complaints = getComplaints();

  setText("ovTotalCustomers", customers.length);
  setText("ovTotalServices", services.length);
  setText("ovPendingComplaints", complaints.filter(c => c.status !== "Completed" && c.status !== "Closed").length);
  setText("ovCompletedServices", services.filter(s => s.status === "Completed").length);

  const revenue = services.filter(s => s.status === "Completed").reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  setText("ovRevenue", "\u20B9" + revenue.toLocaleString("en-IN"));
}

/* ---------- Notifications ---------- */
function renderNotifications() {
  const wrap = document.getElementById("notificationList");
  if (!wrap) return;

  const services = getServices();
  const complaints = getComplaints();
  const today = new Date().toISOString().split("T")[0];

  const todaysJobs = services.filter(s => s.preferredDate === today && s.status !== "Completed");
  const upcoming = services.filter(s => {
    const days = ccDaysBetween(s.preferredDate);
    return days >= 0 && days <= 2 && s.status === "Pending";
  });
  const pendingComplaints = complaints.filter(c => c.status === "Pending");

  const items = [];
  todaysJobs.forEach(s => items.push({
    icon: "fa-calendar-day", type: "job",
    text: `Today's job: ${s.serviceType} for service ${s.id} at ${s.preferredTime}`
  }));
  upcoming.forEach(s => items.push({
    icon: "fa-clock", type: "upcoming",
    text: `Upcoming service ${s.id} (${s.serviceType}) scheduled on ${ccFormatDate(s.preferredDate)}`
  }));
  pendingComplaints.forEach(c => items.push({
    icon: "fa-triangle-exclamation", type: "complaint",
    text: `Unhandled complaint: "${c.title}" (${c.priority} priority)`
  }));

  setText("notifCount", items.length);

  wrap.innerHTML = items.length
    ? items.map(i => `
      <div class="notif-item notif-${i.type}">
        <i class="fa-solid ${i.icon}"></i>
        <span>${i.text}</span>
      </div>`).join("")
    : `<p class="empty-row">No alerts right now. All caught up!</p>`;
}

/* ---------- Manage Customers ---------- */
function renderCustomers() {
  const tbody = document.getElementById("customersBody");
  if (!tbody) return;
  let list = getCustomers();

  if (adminState.custSearch) {
    const q = adminState.custSearch.toLowerCase();
    list = list.filter(c =>
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.mobile.includes(q)
    );
  }

  tbody.innerHTML = list.length ? list.map(c => {
    const svcCount = getServicesByCustomer(c.id).length;
    return `
    <tr>
      <td>${c.fullName}</td>
      <td>${c.mobile}</td>
      <td>${c.email}</td>
      <td>${svcCount}</td>
      <td>${ccFormatDate(c.createdAt)}</td>
      <td class="actions-cell">
        <button class="icon-btn" title="Edit" data-edit-customer="${c.id}"><i class="fa-solid fa-pen"></i></button>
        <button class="icon-btn danger" title="Delete" data-delete-customer="${c.id}"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>`;
  }).join("") : `<tr><td colspan="6" class="empty-row">No customers found.</td></tr>`;

  tbody.querySelectorAll("[data-edit-customer]").forEach(btn => {
    btn.addEventListener("click", () => openEditCustomerModal(btn.dataset.editCustomer));
  });
  tbody.querySelectorAll("[data-delete-customer]").forEach(btn => {
    btn.addEventListener("click", () => handleDeleteCustomer(btn.dataset.deleteCustomer));
  });
}

function openEditCustomerModal(customerId) {
  const customer = getCustomerById(customerId);
  if (!customer) return;
  openModal(`
    <h3><i class="fa-solid fa-user-pen"></i> Edit Customer</h3>
    <form id="editCustomerForm" class="modal-form">
      <label>Full Name</label>
      <input type="text" id="editCustName" value="${customer.fullName}" required>
      <label>Mobile</label>
      <input type="text" id="editCustMobile" value="${customer.mobile}" required>
      <label>Email</label>
      <input type="email" id="editCustEmail" value="${customer.email}" required>
      <label>Address</label>
      <textarea id="editCustAddress" rows="2" required>${customer.address}</textarea>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="modalCancelBtn">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Changes</button>
      </div>
    </form>
  `);

  document.getElementById("editCustomerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    updateCustomer(customerId, {
      fullName: document.getElementById("editCustName").value.trim(),
      mobile: document.getElementById("editCustMobile").value.trim(),
      email: document.getElementById("editCustEmail").value.trim(),
      address: document.getElementById("editCustAddress").value.trim()
    });
    closeModal();
    renderCustomers();
    renderOverview();
    ccToast("Customer updated successfully.", "success");
  });
}

async function handleDeleteCustomer(customerId) {
  const ok = await ccConfirm("This will permanently remove the customer and cannot be undone.", "Delete this customer?");
  if (!ok) return;
  deleteCustomer(customerId);
  renderCustomers();
  renderOverview();
  ccToast("Customer deleted.", "success");
}

/* ---------- Manage Service Requests ---------- */
function renderServiceRequests() {
  const tbody = document.getElementById("servicesBody");
  if (!tbody) return;
  let list = getServices().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (adminState.svcStatusFilter !== "All") {
    list = list.filter(s => s.status === adminState.svcStatusFilter);
  }
  if (adminState.svcSearch) {
    const q = adminState.svcSearch.toLowerCase();
    list = list.filter(s => {
      const cust = getCustomerById(s.customerId);
      return s.id.toLowerCase().includes(q) ||
        s.serviceType.toLowerCase().includes(q) ||
        (cust && cust.fullName.toLowerCase().includes(q));
    });
  }

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  adminState.svcPage = Math.min(adminState.svcPage, totalPages);
  const pageItems = list.slice((adminState.svcPage - 1) * pageSize, adminState.svcPage * pageSize);

  tbody.innerHTML = pageItems.length ? pageItems.map(s => {
    const cust = getCustomerById(s.customerId);
    return `
    <tr>
      <td>${s.id}</td>
      <td>${cust ? cust.fullName : "Unknown"}</td>
      <td>${s.serviceType}</td>
      <td>${ccFormatDate(s.preferredDate)} ${s.preferredTime}</td>
      <td>${s.technician || "<span class='text-muted small'>Unassigned</span>"}</td>
      <td>${ccStatusBadge(s.status)}</td>
      <td class="actions-cell">
        <button class="icon-btn" title="Manage" data-manage-service="${s.id}"><i class="fa-solid fa-gears"></i></button>
      </td>
    </tr>`;
  }).join("") : `<tr><td colspan="7" class="empty-row">No service requests found.</td></tr>`;

  const pager = document.getElementById("servicesPagination");
  if (pager) {
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button class="page-btn ${i === adminState.svcPage ? 'active' : ''}" data-svc-page="${i}">${i}</button>`;
    }
    pager.innerHTML = html;
    pager.querySelectorAll("[data-svc-page]").forEach(btn => {
      btn.addEventListener("click", () => { adminState.svcPage = parseInt(btn.dataset.svcPage, 10); renderServiceRequests(); });
    });
  }

  tbody.querySelectorAll("[data-manage-service]").forEach(btn => {
    btn.addEventListener("click", () => openManageServiceModal(btn.dataset.manageService));
  });
}

function openManageServiceModal(serviceId) {
  const s = getServices().find(x => x.id === serviceId);
  if (!s) return;
  const cust = getCustomerById(s.customerId);

  openModal(`
    <h3><i class="fa-solid fa-screwdriver-wrench"></i> Manage Service ${s.id}</h3>
    <div class="modal-summary">
      <p><strong>Customer:</strong> ${cust ? cust.fullName : "Unknown"} (${cust ? cust.mobile : "-"})</p>
      <p><strong>AC:</strong> ${s.acBrand} ${s.acType}, ${s.capacity}</p>
      <p><strong>Type:</strong> ${s.serviceType}</p>
      <p><strong>Requested:</strong> ${ccFormatDate(s.preferredDate)} at ${s.preferredTime}</p>
      <p><strong>Address:</strong> ${s.address}</p>
      ${s.description ? `<p><strong>Notes:</strong> ${s.description}</p>` : ""}
    </div>
    <form id="manageServiceForm" class="modal-form">
      <label>Status</label>
      <select id="mgStatus">
        ${["Pending", "Assigned", "In Progress", "Completed", "Rejected"].map(st =>
          `<option value="${st}" ${s.status === st ? "selected" : ""}>${st}</option>`).join("")}
      </select>

      <label>Technician Name</label>
      <input type="text" id="mgTechName" value="${s.technician || ""}" placeholder="e.g. Ravi Shankar">

      <label>Technician Mobile</label>
      <input type="text" id="mgTechMobile" value="${s.technicianMobile || ""}" placeholder="10-digit mobile">

      <label>Scheduled Date</label>
      <input type="date" id="mgSvcDate" value="${s.preferredDate}">

      <label>Scheduled Time</label>
      <input type="time" id="mgSvcTime" value="${to24Hour(s.preferredTime)}">

      <label>Amount (&#8377;)</label>
      <input type="number" id="mgAmount" value="${s.amount || 0}" min="0">

      <label>Work Done / Notes</label>
      <textarea id="mgWorkDone" rows="2">${s.workDone || ""}</textarea>

      <div class="modal-actions wrap">
        <button type="button" class="btn btn-danger" id="mgRejectBtn"><i class="fa-solid fa-ban"></i> Reject</button>
        <button type="button" class="btn btn-outline" id="modalCancelBtn">Cancel</button>
        <button type="submit" class="btn btn-primary"><i class="fa-solid fa-check"></i> Save & Update</button>
      </div>
    </form>
  `);

  document.getElementById("mgRejectBtn").addEventListener("click", () => {
    updateService(serviceId, { status: "Rejected" });
    closeModal();
    renderServiceRequests();
    renderOverview();
    renderNotifications();
    ccToast("Service request rejected.", "warning");
  });

  document.getElementById("manageServiceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const status = document.getElementById("mgStatus").value;
    const patch = {
      status,
      technician: document.getElementById("mgTechName").value.trim(),
      technicianMobile: document.getElementById("mgTechMobile").value.trim(),
      preferredDate: document.getElementById("mgSvcDate").value,
      preferredTime: formatTimeDisplay(document.getElementById("mgSvcTime").value),
      amount: Number(document.getElementById("mgAmount").value) || 0,
      workDone: document.getElementById("mgWorkDone").value.trim()
    };
    if (status === "Completed") patch.completedDate = new Date().toISOString().split("T")[0];
    updateService(serviceId, patch);
    closeModal();
    renderServiceRequests();
    renderOverview();
    renderNotifications();
    renderReports();
    ccToast("Service request updated successfully.", "success");
  });
}

function to24Hour(timeStr) {
  if (!timeStr) return "10:00";
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!match) return "10:00";
  let [, h, m, ampm] = match;
  h = parseInt(h, 10);
  if (ampm) {
    ampm = ampm.toUpperCase();
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
  }
  return `${String(h).padStart(2, "0")}:${m}`;
}
function formatTimeDisplay(time24) {
  if (!time24) return "";
  let [h, m] = time24.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

/* ---------- Complaint Management ---------- */
function renderComplaints() {
  const wrap = document.getElementById("adminComplaintList");
  if (!wrap) return;
  let list = getComplaints().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (adminState.cmpFilter !== "All") {
    list = list.filter(c => c.status === adminState.cmpFilter);
  }

  wrap.innerHTML = list.length ? list.map(c => {
    const cust = getCustomerById(c.customerId);
    return `
    <div class="card complaint-card">
      <div class="complaint-mini-head">
        <div>
          <strong>${c.title}</strong>
          <span class="text-muted small">&nbsp;&bull; ${cust ? cust.fullName : "Unknown"} &bull; ${ccFormatDate(c.createdAt)}</span>
        </div>
        ${ccPriorityBadge(c.priority)}
      </div>
      <p>${c.description}</p>
      ${c.image ? `<img src="${c.image}" class="complaint-attachment" alt="Attachment">` : ""}
      <div class="complaint-mini-head">
        ${ccStatusBadge(c.status)}
        <div class="actions-cell">
          <button class="icon-btn" title="Reply / Update" data-reply-complaint="${c.id}"><i class="fa-solid fa-reply"></i></button>
          ${c.status !== "Closed" ? `<button class="icon-btn danger" title="Close Complaint" data-close-complaint="${c.id}"><i class="fa-solid fa-box-archive"></i></button>` : ""}
        </div>
      </div>
      ${c.reply ? `<div class="admin-reply"><i class="fa-solid fa-reply"></i> ${c.reply}</div>` : ""}
    </div>`;
  }).join("") : `<p class="empty-row">No complaints match this filter.</p>`;

  wrap.querySelectorAll("[data-reply-complaint]").forEach(btn => {
    btn.addEventListener("click", () => openReplyModal(btn.dataset.replyComplaint));
  });
  wrap.querySelectorAll("[data-close-complaint]").forEach(btn => {
    btn.addEventListener("click", () => handleCloseComplaint(btn.dataset.closeComplaint));
  });
}

function openReplyModal(complaintId) {
  const c = getComplaints().find(x => x.id === complaintId);
  if (!c) return;
  openModal(`
    <h3><i class="fa-solid fa-comments"></i> Respond to Complaint</h3>
    <p class="modal-summary"><strong>${c.title}</strong><br>${c.description}</p>
    <form id="replyForm" class="modal-form">
      <label>Status</label>
      <select id="replyStatus">
        ${["Pending", "Assigned", "In Progress", "Completed", "Closed"].map(st =>
          `<option value="${st}" ${c.status === st ? "selected" : ""}>${st}</option>`).join("")}
      </select>
      <label>Reply Message</label>
      <textarea id="replyMessage" rows="3" placeholder="Type your response to the customer...">${c.reply || ""}</textarea>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline" id="modalCancelBtn">Cancel</button>
        <button type="submit" class="btn btn-primary">Send & Update</button>
      </div>
    </form>
  `);

  document.getElementById("replyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    updateComplaint(complaintId, {
      status: document.getElementById("replyStatus").value,
      reply: document.getElementById("replyMessage").value.trim()
    });
    closeModal();
    renderComplaints();
    renderOverview();
    renderNotifications();
    ccToast("Reply sent to customer.", "success");
  });
}

async function handleCloseComplaint(complaintId) {
  const ok = await ccConfirm("This marks the complaint as resolved and closes it.", "Close this complaint?");
  if (!ok) return;
  updateComplaint(complaintId, { status: "Closed" });
  renderComplaints();
  renderOverview();
  renderNotifications();
  ccToast("Complaint closed.", "success");
}

/* ---------- Reports ---------- */
function renderReports() {
  const services = getServices();
  setText("repTotalServices", services.length);
  setText("repCompleted", services.filter(s => s.status === "Completed").length);
  setText("repPending", services.filter(s => s.status === "Pending" || s.status === "Assigned" || s.status === "In Progress").length);

  // Monthly breakdown for last 6 months
  const monthly = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    monthly[key] = 0;
  }
  services.forEach(s => {
    const d = new Date(s.preferredDate);
    const key = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    if (key in monthly) monthly[key]++;
  });

  const chart = document.getElementById("monthlyChart");
  if (chart) {
    const max = Math.max(...Object.values(monthly), 1);
    chart.innerHTML = Object.entries(monthly).map(([label, count]) => `
      <div class="bar-col">
        <div class="bar" style="height:${(count / max) * 100}%"><span>${count}</span></div>
        <span class="bar-label">${label}</span>
      </div>
    `).join("");
  }
}

/* ---------- Search & filter wiring ---------- */
function wireSearchAndFilters() {
  const custSearch = document.getElementById("customerSearch");
  if (custSearch) custSearch.addEventListener("input", () => {
    adminState.custSearch = custSearch.value; renderCustomers();
  });

  const svcSearch = document.getElementById("serviceSearch");
  if (svcSearch) svcSearch.addEventListener("input", () => {
    adminState.svcSearch = svcSearch.value; adminState.svcPage = 1; renderServiceRequests();
  });

  const svcFilter = document.getElementById("serviceStatusFilter");
  if (svcFilter) svcFilter.addEventListener("change", () => {
    adminState.svcStatusFilter = svcFilter.value; adminState.svcPage = 1; renderServiceRequests();
  });

  const cmpFilter = document.getElementById("complaintStatusFilter");
  if (cmpFilter) cmpFilter.addEventListener("change", () => {
    adminState.cmpFilter = cmpFilter.value; renderComplaints();
  });
}

/* ---------- Generic modal ---------- */
function openModal(innerHTML) {
  closeModal();
  const modal = document.createElement("div");
  modal.id = "ccAdminModal";
  modal.className = "modal-overlay show";
  modal.innerHTML = `<div class="modal-box">${innerHTML}</div>`;
  document.body.appendChild(modal);
  const cancelBtn = modal.querySelector("#modalCancelBtn");
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
}
function closeModal() {
  const modal = document.getElementById("ccAdminModal");
  if (modal) modal.remove();
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
