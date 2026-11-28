/* ============================================================
   CoolCare - storage.js
   Central LocalStorage data layer. Every other module reads
   and writes data through the functions in this file only,
   so the "backend" logic lives in exactly one place.
   ============================================================ */

const DB_KEYS = {
  CUSTOMERS: "cc_customers",
  ADMIN: "cc_admin",
  SERVICES: "cc_services",
  COMPLAINTS: "cc_complaints",
  SESSION: "cc_session",
  THEME: "cc_theme",
  SEEDED: "cc_seeded_v1"
};

/* ---------- generic helpers ---------- */
function ccGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.error("Storage read error:", key, e);
    return fallback;
  }
}

function ccSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error("Storage write error:", key, e);
    return false;
  }
}

function ccUid(prefix = "ID") {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
}

function ccNowISO() {
  return new Date().toISOString();
}

function ccAddMonths(dateStr, months) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

function ccDaysBetween(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function ccFormatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/* ---------- Customers ---------- */
function getCustomers() { return ccGet(DB_KEYS.CUSTOMERS, []); }
function saveCustomers(list) { return ccSet(DB_KEYS.CUSTOMERS, list); }
function getCustomerById(id) { return getCustomers().find(c => c.id === id); }
function getCustomerByEmail(email) {
  return getCustomers().find(c => c.email.toLowerCase() === email.toLowerCase());
}
function addCustomer(customer) {
  const list = getCustomers();
  list.push(customer);
  saveCustomers(list);
  return customer;
}
function updateCustomer(id, patch) {
  const list = getCustomers();
  const idx = list.findIndex(c => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveCustomers(list);
  return list[idx];
}
function deleteCustomer(id) {
  saveCustomers(getCustomers().filter(c => c.id !== id));
}

/* ---------- Admin ---------- */
function getAdmin() { return ccGet(DB_KEYS.ADMIN, null); }
function saveAdmin(admin) { return ccSet(DB_KEYS.ADMIN, admin); }

/* ---------- Service Requests ---------- */
function getServices() { return ccGet(DB_KEYS.SERVICES, []); }
function saveServices(list) { return ccSet(DB_KEYS.SERVICES, list); }
function getServicesByCustomer(customerId) {
  return getServices().filter(s => s.customerId === customerId)
    .sort((a, b) => new Date(b.preferredDate) - new Date(a.preferredDate));
}
function addService(service) {
  const list = getServices();
  list.push(service);
  saveServices(list);
  return service;
}
function updateService(id, patch) {
  const list = getServices();
  const idx = list.findIndex(s => s.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveServices(list);
  return list[idx];
}
function deleteService(id) {
  saveServices(getServices().filter(s => s.id !== id));
}

/* ---------- Complaints ---------- */
function getComplaints() { return ccGet(DB_KEYS.COMPLAINTS, []); }
function saveComplaints(list) { return ccSet(DB_KEYS.COMPLAINTS, list); }
function getComplaintsByCustomer(customerId) {
  return getComplaints().filter(c => c.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
function addComplaint(complaint) {
  const list = getComplaints();
  list.push(complaint);
  saveComplaints(list);
  return complaint;
}
function updateComplaint(id, patch) {
  const list = getComplaints();
  const idx = list.findIndex(c => c.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveComplaints(list);
  return list[idx];
}
function deleteComplaint(id) {
  saveComplaints(getComplaints().filter(c => c.id !== id));
}

/* ---------- Session ---------- */
function getSession() { return ccGet(DB_KEYS.SESSION, null); }
function setSession(session) { return ccSet(DB_KEYS.SESSION, session); }
function clearSession() { localStorage.removeItem(DB_KEYS.SESSION); }

/* ---------- Theme ---------- */
function getTheme() { return ccGet(DB_KEYS.THEME, "light"); }
function setTheme(theme) { return ccSet(DB_KEYS.THEME, theme); }

/* ---------- Next service calculation (every 6 months from last completed) ---------- */
function computeNextService(customerId) {
  const completed = getServicesByCustomer(customerId)
    .filter(s => s.status === "Completed")
    .sort((a, b) => new Date(b.completedDate || b.preferredDate) - new Date(a.completedDate || a.preferredDate));

  if (completed.length === 0) return null;
  const last = completed[0];
  const lastDate = last.completedDate || last.preferredDate;
  const nextDate = ccAddMonths(lastDate, 6);
  return {
    lastServiceDate: lastDate,
    nextServiceDate: nextDate,
    daysRemaining: ccDaysBetween(nextDate)
  };
}

/* ---------- Warranty (2 years from installation date of most recent AC entry) ---------- */
function computeWarrantyStatus(customerId) {
  const services = getServicesByCustomer(customerId);
  const withInstall = services.find(s => s.installationDate);
  if (!withInstall) return { active: false, label: "No Data" };
  const installDate = new Date(withInstall.installationDate);
  const expiry = new Date(installDate);
  expiry.setFullYear(expiry.getFullYear() + 2);
  const active = expiry > new Date();
  return {
    active,
    label: active ? "Active" : "Expired",
    expiryDate: expiry.toISOString().split("T")[0]
  };
}

/* ============================================================
   SEED DATA - runs once so the app has believable demo content
   ============================================================ */
function ccSeedData() {
  if (ccGet(DB_KEYS.SEEDED, false)) return;

  // Default admin account
  saveAdmin({
    id: "ADMIN-001",
    name: "Admin",
    email: "admin@coolcare.com",
    password: "admin123"
  });

  // Demo customer
  const demoCustomerId = ccUid("CUST");
  addCustomer({
    id: demoCustomerId,
    fullName: "Arjun Kumar",
    mobile: "9876543210",
    email: "demo@coolcare.com",
    password: "demo1234",
    address: "12, Anna Nagar, Madurai, Tamil Nadu",
    avatar: "",
    createdAt: ccNowISO()
  });

  // Demo services for that customer
  const s1 = {
    id: ccUid("SRV"),
    customerId: demoCustomerId,
    acBrand: "LG",
    acType: "Split",
    capacity: "1.5 Ton",
    installationDate: "2023-04-15",
    serviceType: "General Service",
    preferredDate: ccAddMonths(ccNowISO().split("T")[0], -6),
    preferredTime: "10:00 AM",
    address: "12, Anna Nagar, Madurai, Tamil Nadu",
    description: "Routine 6-month checkup",
    status: "Completed",
    technician: "Ravi Shankar",
    technicianMobile: "9123456780",
    amount: 899,
    workDone: "Filter cleaning, gas pressure check, cooling test",
    completedDate: ccAddMonths(ccNowISO().split("T")[0], -6),
    createdAt: ccNowISO()
  };
  const s2 = {
    id: ccUid("SRV"),
    customerId: demoCustomerId,
    acBrand: "LG",
    acType: "Split",
    capacity: "1.5 Ton",
    installationDate: "2023-04-15",
    serviceType: "Gas Filling",
    preferredDate: ccAddMonths(ccNowISO().split("T")[0], -3),
    preferredTime: "02:00 PM",
    address: "12, Anna Nagar, Madurai, Tamil Nadu",
    description: "Low cooling, suspected gas leak",
    status: "Completed",
    technician: "Suresh Babu",
    technicianMobile: "9988776655",
    amount: 2200,
    workDone: "Refilled R32 refrigerant, fixed minor leak at flare joint",
    completedDate: ccAddMonths(ccNowISO().split("T")[0], -3),
    createdAt: ccNowISO()
  };
  const s3 = {
    id: ccUid("SRV"),
    customerId: demoCustomerId,
    acBrand: "LG",
    acType: "Split",
    capacity: "1.5 Ton",
    installationDate: "2023-04-15",
    serviceType: "Cooling Problem",
    preferredDate: ccNowISO().split("T")[0],
    preferredTime: "11:00 AM",
    address: "12, Anna Nagar, Madurai, Tamil Nadu",
    description: "AC blowing warm air intermittently",
    status: "In Progress",
    technician: "Ravi Shankar",
    technicianMobile: "9123456780",
    amount: 0,
    workDone: "",
    completedDate: "",
    createdAt: ccNowISO()
  };
  addService(s1);
  addService(s2);
  addService(s3);

  // Demo complaint
  addComplaint({
    id: ccUid("CMP"),
    customerId: demoCustomerId,
    title: "Water leakage from indoor unit",
    description: "Water is dripping from the indoor unit onto the wall every night.",
    priority: "High",
    image: "",
    status: "Assigned",
    reply: "Technician assigned. Ravi Shankar will visit tomorrow between 10-12 PM.",
    createdAt: ccNowISO()
  });

  ccSet(DB_KEYS.SEEDED, true);
}

// Run seeding immediately on script load
ccSeedData();
