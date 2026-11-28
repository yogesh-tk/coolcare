/* ============================================================
   CoolCare - history.js
   Renders the customer's full service history with search,
   status filter, column sorting, and pagination. Also renders
   a vertical timeline view of the same data.
   ============================================================ */

let historyState = {
  search: "",
  statusFilter: "All",
  sortKey: "preferredDate",
  sortDir: "desc",
  page: 1,
  pageSize: 5
};

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireCustomer();
  if (!session) return;

  renderHistory(session.id);

  const searchInput = document.getElementById("historySearch");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      historyState.search = searchInput.value.toLowerCase();
      historyState.page = 1;
      renderHistory(session.id);
    });
  }

  const statusSelect = document.getElementById("historyStatusFilter");
  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      historyState.statusFilter = statusSelect.value;
      historyState.page = 1;
      renderHistory(session.id);
    });
  }

  document.querySelectorAll("[data-sort-key]").forEach(th => {
    th.addEventListener("click", () => {
      const key = th.dataset.sortKey;
      if (historyState.sortKey === key) {
        historyState.sortDir = historyState.sortDir === "asc" ? "desc" : "asc";
      } else {
        historyState.sortKey = key;
        historyState.sortDir = "asc";
      }
      renderHistory(session.id);
    });
  });
});

function getFilteredHistory(customerId) {
  let list = getServicesByCustomer(customerId);

  if (historyState.statusFilter !== "All") {
    list = list.filter(s => s.status === historyState.statusFilter);
  }
  if (historyState.search) {
    const q = historyState.search;
    list = list.filter(s =>
      s.id.toLowerCase().includes(q) ||
      s.serviceType.toLowerCase().includes(q) ||
      (s.technician || "").toLowerCase().includes(q) ||
      s.acBrand.toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => {
    let av = a[historyState.sortKey] ?? "";
    let bv = b[historyState.sortKey] ?? "";
    if (historyState.sortKey.toLowerCase().includes("date")) {
      av = new Date(av || 0); bv = new Date(bv || 0);
    }
    if (av < bv) return historyState.sortDir === "asc" ? -1 : 1;
    if (av > bv) return historyState.sortDir === "asc" ? 1 : -1;
    return 0;
  });
  return list;
}

function renderHistory(customerId) {
  const all = getFilteredHistory(customerId);
  const tbody = document.getElementById("historyBody");
  const timeline = document.getElementById("historyTimeline");
  const pager = document.getElementById("historyPagination");

  const totalPages = Math.max(1, Math.ceil(all.length / historyState.pageSize));
  historyState.page = Math.min(historyState.page, totalPages);
  const start = (historyState.page - 1) * historyState.pageSize;
  const pageItems = all.slice(start, start + historyState.pageSize);

  if (tbody) {
    tbody.innerHTML = pageItems.length ? pageItems.map(s => `
      <tr>
        <td>${s.id}</td>
        <td>${ccFormatDate(s.preferredDate)}</td>
        <td>${s.technician || "-"}</td>
        <td>${s.workDone || s.serviceType}</td>
        <td>${s.amount ? "&#8377;" + s.amount : "-"}</td>
        <td>${ccStatusBadge(s.status)}</td>
      </tr>
    `).join("") : `<tr><td colspan="6" class="empty-row">No matching service records.</td></tr>`;
  }

  if (timeline) {
    timeline.innerHTML = pageItems.length ? pageItems.map(s => `
      <div class="timeline-item">
        <div class="timeline-dot status-${s.status.replace(/\s+/g, '-').toLowerCase()}"></div>
        <div class="timeline-content card">
          <div class="timeline-head">
            <strong>${s.serviceType}</strong>
            ${ccStatusBadge(s.status)}
          </div>
          <p class="text-muted small">${ccFormatDate(s.preferredDate)} &bull; ${s.acBrand} ${s.acType} (${s.capacity})</p>
          ${s.technician ? `<p><i class="fa-solid fa-user-gear"></i> ${s.technician}</p>` : ""}
          ${s.workDone ? `<p>${s.workDone}</p>` : ""}
          ${s.amount ? `<p class="amount-tag">&#8377;${s.amount}</p>` : ""}
        </div>
      </div>
    `).join("") : `<p class="empty-row">No service history to show yet.</p>`;
  }

  if (pager) {
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button class="page-btn ${i === historyState.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    pager.innerHTML = html;
    pager.querySelectorAll(".page-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        historyState.page = parseInt(btn.dataset.page, 10);
        renderHistory(customerId);
      });
    });
  }
}
