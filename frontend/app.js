const API = "/api";
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let currentUser = null;

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3200);
}
function setMessage(id, message, success = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("success", success);
}
async function api(url, options = {}) {
  const response = await fetch(API + url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
function showPage() {
  const id = (location.hash || "#home").slice(1);
  const allowed = ["home", "about", "how", "login", "register", "submit", "my-complaints", "admin"];
  const target = allowed.includes(id) ? id : "home";
  $$(".page").forEach(page => page.classList.toggle("active", page.id === target));
  $$(".nav-link").forEach(link => link.classList.toggle("active", link.getAttribute("href") === "#" + target));
  $("#mainNav").classList.remove("open");
  if ((target === "submit" || target === "my-complaints") && !currentUser) {
    toast("Please log in to continue.");
    location.hash = "#login";
    return;
  }
  if (target === "admin" && (!currentUser || currentUser.role !== "admin")) {
    toast("Administrator login is required.");
    location.hash = currentUser ? "#home" : "#login";
    return;
  }
  if (target === "my-complaints") loadMyComplaints();
  if (target === "admin") loadAdmin();
  window.scrollTo(0, 0);
}
function updateNavigation() {
  $$(".guest-only").forEach(el => el.classList.toggle("hidden", !!currentUser));
  $$(".auth-only").forEach(el => el.classList.toggle("hidden", !currentUser));
  $$(".admin-only").forEach(el => el.classList.toggle("hidden", !currentUser || currentUser.role !== "admin"));
}
function dateText(value) {
  return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function statusClass(status) {
  if (status === "Resolved") return "status-resolved";
  if (status === "In Progress") return "status-progress";
  return "status-pending";
}
async function loadMe() {
  try {
    const data = await api("/auth/me");
    currentUser = data.user;
  } catch { currentUser = null; }
  updateNavigation();
}
$("#menuToggle").addEventListener("click", () => $("#mainNav").classList.toggle("open"));
window.addEventListener("hashchange", showPage);

$("#registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/auth/register", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) });
    currentUser = data.user; updateNavigation(); toast(data.message); location.hash = "#submit";
  } catch (error) { setMessage("registerMessage", error.message); }
});
$("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const data = await api("/auth/login", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) });
    currentUser = data.user; updateNavigation(); toast(data.message);
    location.hash = currentUser.role === "admin" ? "#admin" : "#my-complaints";
  } catch (error) { setMessage("loginMessage", error.message); }
});
$("#logoutBtn").addEventListener("click", async () => {
  try { await api("/auth/logout", { method: "POST", body: "{}" }); } catch {}
  currentUser = null; updateNavigation(); toast("You have logged out."); location.hash = "#home";
});
$("#complaintForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  try {
    const data = await api("/complaints", { method: "POST", body: JSON.stringify(Object.fromEntries(form)) });
    formElement.reset(); setMessage("complaintMessage", data.message, true); toast(data.message);
    setTimeout(() => { location.hash = "#my-complaints"; }, 700);
  } catch (error) { setMessage("complaintMessage", error.message); }
});

async function loadMyComplaints() {
  const container = $("#myComplaintList");
  container.innerHTML = '<div class="loading">Loading your complaints...</div>';
  try {
    const data = await api("/complaints/mine");
    if (!data.complaints.length) {
      container.innerHTML = '<div class="empty-cell">You have not submitted any complaints yet. <a class="text-link" href="#submit">Report your first issue ↗</a></div>';
      return;
    }
    container.innerHTML = data.complaints.map(item => `
      <article class="complaint-item">
        <div><h3>#${item.complaint_id} · ${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.category)} · ${escapeHtml(item.location)}</p>
          <p>${escapeHtml(item.description)}</p>
          <div class="complaint-meta">Submitted ${dateText(item.created_at)}</div>
        </div>
        <div><span class="status ${statusClass(item.status)}">${item.status}</span></div>
      </article>`).join("");
  } catch (error) { container.innerHTML = `<div class="empty-cell">${escapeHtml(error.message)}</div>`; }
}
async function loadAdmin() {
  const body = $("#adminTable");
  body.innerHTML = '<tr><td colspan="6" class="empty-cell">Loading reports...</td></tr>';
  try {
    const data = await api("/complaints/admin/all");
    const s = data.stats;
    $("#adminStats").innerHTML = `
      <div class="metric"><small>Total reports</small><strong>${s.total}</strong></div>
      <div class="metric"><small>Pending</small><strong>${s.pending}</strong></div>
      <div class="metric"><small>In progress</small><strong>${s.in_progress}</strong></div>
      <div class="metric"><small>Resolved</small><strong>${s.resolved}</strong></div>`;
    if (!data.complaints.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty-cell">No complaints have been submitted yet.</td></tr>';
      return;
    }
    body.innerHTML = data.complaints.map(item => `
      <tr>
        <td><strong>#${item.complaint_id} · ${escapeHtml(item.title)}</strong><br><small>${escapeHtml(item.category)}</small></td>
        <td>${escapeHtml(item.citizen_name)}<br><small>${escapeHtml(item.citizen_email)}</small></td>
        <td>${escapeHtml(item.location)}</td>
        <td>${dateText(item.created_at)}</td>
        <td><span class="status ${statusClass(item.status)}">${item.status}</span></td>
        <td><select class="status-select" data-id="${item.complaint_id}" aria-label="Update complaint status">
          ${["Pending", "In Progress", "Resolved"].map(status => `<option ${status === item.status ? "selected" : ""}>${status}</option>`).join("")}
        </select></td>
      </tr>`).join("");
    $$(".status-select").forEach(select => select.addEventListener("change", async (event) => {
      try {
        await api(`/complaints/${event.target.dataset.id}/status`, {
          method: "PATCH", body: JSON.stringify({ status: event.target.value })
        });
        toast("Complaint status updated."); loadAdmin();
      } catch (error) { toast(error.message); }
    }));
  } catch (error) {
    body.innerHTML = `<tr><td colspan="6" class="empty-cell">${escapeHtml(error.message)}</td></tr>`;
  }
}
$("#refreshAdmin").addEventListener("click", loadAdmin);
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
(async function init() {
  await loadMe();
  showPage();
})();
