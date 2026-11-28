/* ============================================================
   CoolCare - service.js
   Handles the "Book New Service" form: validation, saving the
   request to LocalStorage tied to the logged-in customer.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireCustomer();
  if (!session) return;
  const customer = getCustomerById(session.id);
  if (!customer) return;

  // Pre-fill address from profile
  const addressInput = document.getElementById("svcAddress");
  if (addressInput && !addressInput.value) addressInput.value = customer.address;

  // Set min date to today
  const dateInput = document.getElementById("svcPreferredDate");
  if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];

  const form = document.getElementById("serviceForm");
  if (form) initServiceForm(form, customer);
});

function initServiceForm(form, customer) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const brand = document.getElementById("svcBrand");
    const acType = document.getElementById("svcAcType");
    const capacity = document.getElementById("svcCapacity");
    const installDate = document.getElementById("svcInstallDate");
    const serviceType = document.getElementById("svcServiceType");
    const preferredDate = document.getElementById("svcPreferredDate");
    const preferredTime = document.getElementById("svcPreferredTime");
    const address = document.getElementById("svcAddress");
    const description = document.getElementById("svcDescription");

    let valid = true;
    valid = vApply(brand, vRequired(brand.value, "AC brand")) && valid;
    valid = vApply(acType, vRequired(acType.value, "AC type")) && valid;
    valid = vApply(capacity, vRequired(capacity.value, "Capacity")) && valid;
    valid = vApply(installDate, vRequired(installDate.value, "Installation date")) && valid;
    valid = vApply(serviceType, vRequired(serviceType.value, "Service type")) && valid;
    valid = vApply(preferredDate, vDateNotPast(preferredDate.value, "Preferred date")) && valid;
    valid = vApply(preferredTime, vRequired(preferredTime.value, "Preferred time")) && valid;
    valid = vApply(address, vRequired(address.value, "Address")) && valid;

    if (!valid) {
      ccToast("Please fix the highlighted fields.", "error");
      return;
    }

    ccShowLoader();
    setTimeout(() => {
      const service = {
        id: ccUid("SRV"),
        customerId: customer.id,
        acBrand: brand.value,
        acType: acType.value,
        capacity: capacity.value,
        installationDate: installDate.value,
        serviceType: serviceType.value,
        preferredDate: preferredDate.value,
        preferredTime: preferredTime.value,
        address: address.value.trim(),
        description: description.value.trim(),
        status: "Pending",
        technician: "",
        technicianMobile: "",
        amount: 0,
        workDone: "",
        completedDate: "",
        createdAt: ccNowISO()
      };
      addService(service);
      ccHideLoader();
      ccToast("Service request submitted! We'll confirm shortly.", "success");
      form.reset();
      setTimeout(() => window.location.href = "history.html", 1000);
    }, 500);
  });
}
