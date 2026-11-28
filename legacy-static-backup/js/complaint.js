/* ============================================================
   CoolCare - complaint.js
   Handles raising a new complaint (with image preview, stored
   as a base64 data URL for demo purposes only) and rendering
   the customer's complaint list with a status timeline.
   ============================================================ */

let uploadedImageData = "";

document.addEventListener("DOMContentLoaded", () => {
  const session = ccRequireCustomer();
  if (!session) return;

  const form = document.getElementById("complaintForm");
  if (form) initComplaintForm(form, session);

  const imageInput = document.getElementById("cmpImage");
  if (imageInput) initImagePreview(imageInput);

  renderComplaintList(session.id);
});

function initImagePreview(imageInput) {
  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    const preview = document.getElementById("imagePreview");
    if (!file) { preview.innerHTML = ""; uploadedImageData = ""; return; }

    if (!file.type.startsWith("image/")) {
      ccToast("Please upload a valid image file.", "error");
      imageInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      uploadedImageData = e.target.result;
      preview.innerHTML = `
        <div class="img-preview-box">
          <img src="${uploadedImageData}" alt="Attached photo preview">
          <button type="button" class="img-remove-btn" id="removeImgBtn"><i class="fa-solid fa-xmark"></i></button>
        </div>`;
      document.getElementById("removeImgBtn").addEventListener("click", () => {
        uploadedImageData = "";
        imageInput.value = "";
        preview.innerHTML = "";
      });
    };
    reader.readAsDataURL(file);
  });
}

function initComplaintForm(form, session) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const title = document.getElementById("cmpTitle");
    const description = document.getElementById("cmpDescription");
    const priority = document.getElementById("cmpPriority");

    let valid = true;
    valid = vApply(title, vRequired(title.value, "Complaint title")) && valid;
    valid = vApply(description, vRequired(description.value, "Problem description") || vMinLen(description.value, 10, "Description")) && valid;
    valid = vApply(priority, vRequired(priority.value, "Priority")) && valid;

    if (!valid) {
      ccToast("Please fix the highlighted fields.", "error");
      return;
    }

    ccShowLoader();
    setTimeout(() => {
      const complaint = {
        id: ccUid("CMP"),
        customerId: session.id,
        title: title.value.trim(),
        description: description.value.trim(),
        priority: priority.value,
        image: uploadedImageData,
        status: "Pending",
        reply: "",
        createdAt: ccNowISO()
      };
      addComplaint(complaint);
      ccHideLoader();
      ccToast("Complaint submitted. Our team will respond soon.", "success");
      form.reset();
      document.getElementById("imagePreview").innerHTML = "";
      uploadedImageData = "";
      renderComplaintList(session.id);
    }, 500);
  });
}

function renderComplaintList(customerId) {
  const wrap = document.getElementById("complaintList");
  if (!wrap) return;
  const complaints = getComplaintsByCustomer(customerId);

  if (complaints.length === 0) {
    wrap.innerHTML = `<p class="empty-row">No complaints raised yet.</p>`;
    return;
  }

  const steps = ["Pending", "Assigned", "In Progress", "Completed"];
  wrap.innerHTML = complaints.map(c => {
    const stepIndex = Math.max(steps.indexOf(c.status), 0);
    const pct = ((stepIndex + 1) / steps.length) * 100;
    return `
      <div class="complaint-card card">
        <div class="complaint-mini-head">
          <div>
            <strong>${c.title}</strong>
            <span class="text-muted small">&nbsp;&bull; ${ccFormatDate(c.createdAt)}</span>
          </div>
          ${ccPriorityBadge(c.priority)}
        </div>
        <p>${c.description}</p>
        ${c.image ? `<img src="${c.image}" class="complaint-attachment" alt="Complaint attachment">` : ""}
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="progress-labels">
          ${steps.map((s, i) => `<span class="${i <= stepIndex ? 'reached' : ''}">${s}</span>`).join("")}
        </div>
        ${c.reply ? `<div class="admin-reply"><i class="fa-solid fa-reply"></i> <strong>CoolCare Support:</strong> ${c.reply}</div>` : ""}
      </div>
    `;
  }).join("");
}
