/* ============================================================
   CoolCare - validation.js
   Small, reusable validation helpers used by every form in the
   app. Each function returns either "" (valid) or an error
   message string, so callers can do: const err = vRequired(...)
   ============================================================ */

function vRequired(value, label = "This field") {
  if (!value || String(value).trim() === "") return `${label} is required.`;
  return "";
}

function vMinLen(value, len, label = "This field") {
  if (value && value.trim().length < len) return `${label} must be at least ${len} characters.`;
  return "";
}

function vEmail(value) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!value) return "Email is required.";
  if (!re.test(value)) return "Please enter a valid email address.";
  return "";
}

function vMobile(value) {
  const re = /^[6-9]\d{9}$/;
  if (!value) return "Mobile number is required.";
  if (!re.test(value.trim())) return "Enter a valid 10-digit mobile number.";
  return "";
}

function vPassword(value) {
  if (!value) return "Password is required.";
  if (value.length < 6) return "Password must be at least 6 characters.";
  return "";
}

function vMatch(value1, value2, label = "Fields") {
  if (value1 !== value2) return `${label} do not match.`;
  return "";
}

function vDateNotPast(value, label = "Date") {
  if (!value) return `${label} is required.`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(value);
  if (d < today) return `${label} cannot be in the past.`;
  return "";
}

/**
 * Runs a set of validators against a field, shows/hides an inline
 * error message beneath the input, and toggles an "invalid" class.
 * @param {HTMLElement} inputEl - the form control
 * @param {string} errorMsg - "" if valid, otherwise the message
 * @returns {boolean} true if valid
 */
function vApply(inputEl, errorMsg) {
  if (!inputEl) return errorMsg === "";
  let errorEl = inputEl.parentElement.querySelector(".field-error");
  if (!errorEl) {
    errorEl = document.createElement("small");
    errorEl.className = "field-error";
    inputEl.parentElement.appendChild(errorEl);
  }
  if (errorMsg) {
    inputEl.classList.add("invalid");
    errorEl.textContent = errorMsg;
    errorEl.style.display = "block";
  } else {
    inputEl.classList.remove("invalid");
    errorEl.textContent = "";
    errorEl.style.display = "none";
  }
  return errorMsg === "";
}
