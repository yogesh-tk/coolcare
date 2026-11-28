/* ============================================================
   CoolCare - auth.js
   Handles customer registration, customer/admin login,
   "remember me", and session bootstrapping.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("registerForm");
  if (registerForm) initRegisterForm(registerForm);

  const loginForm = document.getElementById("loginForm");
  if (loginForm) initLoginForm(loginForm);

  // Pre-fill remembered email on login page
  const rememberedEmail = ccGet("cc_remembered_email", "");
  const emailInput = document.getElementById("loginEmail");
  if (emailInput && rememberedEmail) {
    emailInput.value = rememberedEmail;
    const rememberBox = document.getElementById("rememberMe");
    if (rememberBox) rememberBox.checked = true;
  }
});

/* ---------- Registration ---------- */
function initRegisterForm(form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const fullName = document.getElementById("regFullName");
    const mobile = document.getElementById("regMobile");
    const email = document.getElementById("regEmail");
    const password = document.getElementById("regPassword");
    const confirmPassword = document.getElementById("regConfirmPassword");
    const address = document.getElementById("regAddress");

    let valid = true;
    valid = vApply(fullName, vRequired(fullName.value, "Full name") || vMinLen(fullName.value, 3, "Full name")) && valid;
    valid = vApply(mobile, vMobile(mobile.value)) && valid;
    valid = vApply(email, vEmail(email.value)) && valid;
    valid = vApply(password, vPassword(password.value)) && valid;
    valid = vApply(confirmPassword, vMatch(password.value, confirmPassword.value, "Passwords")) && valid;
    valid = vApply(address, vRequired(address.value, "Address")) && valid;

    if (!valid) {
      ccToast("Please fix the highlighted fields.", "error");
      return;
    }

    if (getCustomerByEmail(email.value)) {
      vApply(email, "An account with this email already exists.");
      ccToast("Email already registered. Try logging in.", "error");
      return;
    }

    ccShowLoader();
    setTimeout(() => {
      const customer = {
        id: ccUid("CUST"),
        fullName: fullName.value.trim(),
        mobile: mobile.value.trim(),
        email: email.value.trim().toLowerCase(),
        password: password.value,
        address: address.value.trim(),
        avatar: "",
        createdAt: ccNowISO()
      };
      addCustomer(customer);
      ccHideLoader();
      ccToast("Account created successfully! Please log in.", "success");
      setTimeout(() => window.location.href = "login.html", 1200);
    }, 500);
  });
}

/* ---------- Login (handles both customer & admin tabs) ---------- */
function initLoginForm(form) {
  const roleTabs = document.querySelectorAll(".role-tab");
  let activeRole = "customer";

  roleTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      roleTabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      activeRole = tab.dataset.role;
      document.getElementById("loginHint").textContent = activeRole === "admin"
        ? "Demo admin: admin@coolcare.com / admin123"
        : "Demo customer: demo@coolcare.com / demo1234";
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const rememberBox = document.getElementById("rememberMe");

    let valid = true;
    valid = vApply(emailInput, vEmail(emailInput.value)) && valid;
    valid = vApply(passwordInput, vRequired(passwordInput.value, "Password")) && valid;
    if (!valid) return;

    ccShowLoader();

    setTimeout(() => {
      const email = emailInput.value.trim().toLowerCase();
      const password = passwordInput.value;

      if (activeRole === "admin") {
        const admin = getAdmin();
        if (admin && admin.email.toLowerCase() === email && admin.password === password) {
          setSession({ role: "admin", id: admin.id, name: admin.name, email: admin.email });
          handleRememberMe(rememberBox, email);
          ccHideLoader();
          ccToast(`Welcome back, ${admin.name}!`, "success");
          setTimeout(() => window.location.href = "admin.html", 700);
          return;
        }
      } else {
        const customer = getCustomerByEmail(email);
        if (customer && customer.password === password) {
          setSession({ role: "customer", id: customer.id, name: customer.fullName, email: customer.email });
          handleRememberMe(rememberBox, email);
          ccHideLoader();
          ccToast(`Welcome back, ${customer.fullName.split(" ")[0]}!`, "success");
          setTimeout(() => window.location.href = "dashboard.html", 700);
          return;
        }
      }

      ccHideLoader();
      vApply(passwordInput, "Invalid email or password.");
      ccToast("Invalid credentials. Please try again.", "error");
    }, 500);
  });
}

function handleRememberMe(rememberBox, email) {
  if (rememberBox && rememberBox.checked) {
    ccSet("cc_remembered_email", email);
  } else {
    localStorage.removeItem("cc_remembered_email");
  }
}
