/* ============================================================
   CoolCare - dashboard.js
   Builds the customer dashboard: welcome banner, stat cards,
   next-service reminder, warranty status, recent history and
   complaint status snapshot.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireCustomer();
  if (!session) return;

  const customer = getCustomerById(session.id);
  if (!customer) return;

  renderWelcome(customer);
  renderStatCards(customer.id);
  renderReminderCard(customer.id);
  renderWarrantyCard(customer.id);
  renderRecentHistory(customer.id);
  renderComplaintSnapshot(customer.id);
});

function renderWelcome(customer) {
  const nameEl = document.getElementById("welcomeName");
  if (nameEl) nameEl.textContent = customer.fullName.split(" ")[0];
  const avatarEls = document.querySelectorAll(".user-avatar-initial");
  avatarEls.forEach(el => el.textContent = customer.fullName.charAt(0).toUpperCase());
  const nameEls = document.querySelectorAll(".user-name-display");
  nameEls.forEach(el => el.textContent = customer.fullName);
}

function renderStatCards(customerId) {
  const services = getServicesByCustomer(customerId);
  const complaints = getComplaintsByCustomer(customerId);
  const next = computeNextService(customerId);

  setText("statTotalServices", services.length);
  setText("statNextService", next ? ccFormatDate(next.nextServiceDate) : "Book your first service");
  setText("statLastService", next ? ccFormatDate(next.lastServiceDate) : "-");
  setText("statOpenComplaints", complaints.filter(c => c.status !== "Completed" && c.status !== "Closed").length);
}

function renderReminderCard(customerId) {
  const card = document.getElementById("reminderCard");
  if (!card) return;
  const next = computeNextService(customerId);

  if (!next) {
    card.innerHTML = `
      <div class="reminder-icon"><i class="fa-solid fa-snowflake"></i></div>
      <div>
        <h4>No service history yet</h4>
        <p>Book your first AC service to start tracking your 6-month maintenance cycle.</p>
      </div>`;
    return;
  }

  const days = next.daysRemaining;
  let tone = "ok", label = `${days} days remaining`;
  if (days < 0) { tone = "overdue"; label = `${Math.abs(days)} days overdue`; }
  else if (days <= 7) { tone = "soon"; label = `${days} day(s) left - due soon`; }

  card.classList.remove("ok", "soon", "overdue");
  card.classList.add(tone);
  card.innerHTML = `
    <div class="reminder-icon"><i class="fa-solid fa-calendar-check"></i></div>
    <div>
      <h4>Next Service: ${ccFormatDate(next.nextServiceDate)}</h4>
      <p>${label} &bull; Last serviced on ${ccFormatDate(next.lastServiceDate)}</p>
    </div>
    <a href="service.html" class="btn btn-primary btn-sm">Book Now</a>
  `;
}

function renderWarrantyCard(customerId) {
  const el = document.getElementById("warrantyStatus");
  if (!el) return;
  const w = computeWarrantyStatus(customerId);
  el.innerHTML = w.active
    ? `<span class="badge badge-completed"><i class="fa-solid fa-shield-halved"></i> Active until ${ccFormatDate(w.expiryDate)}</span>`
    : w.label === "No Data"
      ? `<span class="badge badge-pending">No installation data</span>`
      : `<span class="badge badge-rejected"><i class="fa-solid fa-shield-halved"></i> Expired on ${ccFormatDate(w.expiryDate)}</span>`;
}

function renderRecentHistory(customerId) {
  const tbody = document.getElementById("recentHistoryBody");
  if (!tbody) return;
  const services = getServicesByCustomer(customerId).slice(0, 5);

  if (services.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No services booked yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = services.map(s => `
    <tr>
      <td>${s.id}</td>
      <td>${ccFormatDate(s.preferredDate)}</td>
      <td>${s.technician || "-"}</td>
      <td>${s.serviceType}</td>
      <td>${s.amount ? "&#8377;" + s.amount : "-"}</td>
      <td>${ccStatusBadge(s.status)}</td>
    </tr>
  `).join("");
}

function renderComplaintSnapshot(customerId) {
  const wrap = document.getElementById("complaintSnapshot");
  if (!wrap) return;
  const complaints = getComplaintsByCustomer(customerId).slice(0, 3);

  if (complaints.length === 0) {
    wrap.innerHTML = `<p class="empty-row">No complaints raised. Everything's cooling smoothly!</p>`;
    return;
  }

  const steps = ["Pending", "Assigned", "In Progress", "Completed"];
  wrap.innerHTML = complaints.map(c => {
    const stepIndex = steps.indexOf(c.status);
    const pct = ((stepIndex + 1) / steps.length) * 100;
    return `
      <div class="complaint-mini">
        <div class="complaint-mini-head">
          <strong>${c.title}</strong>
          ${ccPriorityBadge(c.priority)}
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="progress-labels">
          ${steps.map((s, i) => `<span class="${i <= stepIndex ? 'reached' : ''}">${s}</span>`).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
