/* ============================================================
   CoolCare - profile.js
   View & edit profile details, view saved address, and change
   password with current-password verification.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireCustomer();
  if (!session) return;
  const customer = getCustomerById(session.id);
  if (!customer) return;

  populateProfile(customer);

  const profileForm = document.getElementById("profileForm");
  if (profileForm) initProfileForm(profileForm, customer);

  const passwordForm = document.getElementById("passwordForm");
  if (passwordForm) initPasswordForm(passwordForm, customer);
});

function populateProfile(customer) {
  const initial = document.getElementById("profileAvatarInitial");
  if (initial) initial.textContent = customer.fullName.charAt(0).toUpperCase();

  setVal("profFullName", customer.fullName);
  setVal("profMobile", customer.mobile);
  setVal("profEmail", customer.email);
  setVal("profAddress", customer.address);

  const addressView = document.getElementById("addressView");
  if (addressView) addressView.textContent = customer.address;

  const memberSince = document.getElementById("memberSince");
  if (memberSince) memberSince.textContent = ccFormatDate(customer.createdAt);
}

function initProfileForm(form, customer) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fullName = document.getElementById("profFullName");
    const mobile = document.getElementById("profMobile");
    const address = document.getElementById("profAddress");

    let valid = true;
    valid = vApply(fullName, vRequired(fullName.value, "Full name")) && valid;
    valid = vApply(mobile, vMobile(mobile.value)) && valid;
    valid = vApply(address, vRequired(address.value, "Address")) && valid;
    if (!valid) { ccToast("Please fix the highlighted fields.", "error"); return; }

    ccShowLoader();
    setTimeout(() => {
      updateCustomer(customer.id, {
        fullName: fullName.value.trim(),
        mobile: mobile.value.trim(),
        address: address.value.trim()
      });
      const session = getSession();
      session.name = fullName.value.trim();
      setSession(session);
      ccHideLoader();
      ccToast("Profile updated successfully.", "success");
      populateProfile(getCustomerById(customer.id));
    }, 400);
  });
}

function initPasswordForm(form, customer) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const current = document.getElementById("currentPassword");
    const next = document.getElementById("newPassword");
    const confirm = document.getElementById("confirmNewPassword");

    let valid = true;
    valid = vApply(current, vRequired(current.value, "Current password")) && valid;
    valid = vApply(next, vPassword(next.value)) && valid;
    valid = vApply(confirm, vMatch(next.value, confirm.value, "Passwords")) && valid;
    if (!valid) return;

    const latest = getCustomerById(customer.id);
    if (latest.password !== current.value) {
      vApply(current, "Current password is incorrect.");
      ccToast("Current password is incorrect.", "error");
      return;
    }

    ccShowLoader();
    setTimeout(() => {
      updateCustomer(customer.id, { password: next.value });
      ccHideLoader();
      ccToast("Password changed successfully.", "success");
      form.reset();
    }, 400);
  });
}

function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}
