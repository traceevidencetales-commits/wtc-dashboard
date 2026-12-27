
const $ = (id) => document.getElementById(id);

let customers = JSON.parse(localStorage.getItem("wtc_customers") || "[]");
let campaigns = JSON.parse(localStorage.getItem("wtc_campaigns") || "[]");

function saveData() {
  localStorage.setItem("wtc_customers", JSON.stringify(customers));
  localStorage.setItem("wtc_campaigns", JSON.stringify(campaigns));
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("hidden", page.id !== pageId);
  });

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

function updateDashboard() {
  $("totalCustomers").textContent = customers.length;
  $("totalCampaigns").textContent = campaigns.length;
  $("completedCampaigns").textContent =
    campaigns.filter(c => c.status === "Completed").length;

  $("currentDate").textContent = new Date().toLocaleDateString();

  const activity = $("recentActivity");
  const recent = [
    ...customers.map(c => ({ text: "Customer added: " + c.name, date: c.created })),
    ...campaigns.map(c => ({ text: "Campaign created: " + c.title, date: c.created }))
  ].sort((a, b) => b.date - a.date).slice(0, 6);

  activity.innerHTML = recent.length
    ? recent.map(item => `<div class="record-item">${escapeHTML(item.text)}</div>`).join("")
    : "No activity yet.";

  renderCustomers();
  renderCampaigns();
  renderCustomerOptions();
  renderReports();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

$("customerForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("customerName").value.trim();
  const email = $("customerEmail").value.trim();

  if (!name) return;

  customers.push({
    id: Date.now(),
    name,
    email,
    created: Date.now()
  });

  saveData();
  $("customerForm").reset();
  updateDashboard();
  alert("Customer added successfully!");
});

function renderCustomers() {
  const list = $("customerList");

  if (!customers.length) {
    list.textContent = "No customers added.";
    return;
  }

  list.innerHTML = customers.map(customer => `
    <div class="record-item">
      <div>
        <strong>${escapeHTML(customer.name)}</strong>
        <small>${escapeHTML(customer.email || "No email provided")}</small>
      </div>
      <button class="delete-btn" data-delete-customer="${customer.id}">Delete</button>
    </div>
  `).join("");
}

$("customerList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-customer]");
  if (!button) return;

  const id = Number(button.dataset.deleteCustomer);
  if (!confirm("Delete this customer? Their campaign records will remain.")) return;

  customers = customers.filter(c => c.id !== id);
  saveData();
  updateDashboard();
});

function renderCustomerOptions() {
  const select = $("campaignCustomer");
  const previous = select.value;

  select.innerHTML = '<option value="">Select customer</option>' +
    customers.map(c =>
      `<option value="${c.id}">${escapeHTML(c.name)}</option>`
    ).join("");

  if (customers.some(c => String(c.id) === previous)) {
    select.value = previous;
  }
}

$("campaignForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("campaignTitle").value.trim();
  const customerId = Number($("campaignCustomer").value);
  const videoUrl = $("videoUrl").value.trim();
  const target = Number($("campaignTarget").value);
  const deadline = $("campaignDeadline").value;

  if (!customers.some(c => c.id === customerId)) {
    alert("Please select a valid customer.");
    return;
  }

  try {
    const url = new URL(videoUrl);
    if (!["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname)) {
      alert("Please enter a valid YouTube video URL.");
      return;
    }
  } catch {
    alert("Please enter a valid video URL.");
    return;
  }

  if (!title || !target || target < 1 || !deadline) {
    alert("Please complete all campaign fields.");
    return;
  }

  campaigns.push({
    id: Date.now(),
    title,
    customerId,
    videoUrl,
    target,
    deadline,
    status: "Active",
    created: Date.now()
  });

  saveData();
  $("campaignForm").reset();
  updateDashboard();
  alert("Campaign record created!");
});

function renderCampaigns() {
  const list = $("campaignList");

  if (!campaigns.length) {
    list.textContent = "No campaigns created.";
    return;
  }

  list.innerHTML = campaigns.map(campaign => {
    const customer = customers.find(c => c.id === campaign.customerId);

    return `
      <div class="record-item">
        <div>
          <strong>${escapeHTML(campaign.title)}</strong>
          <small>Customer: ${escapeHTML(customer?.name || "Customer removed")}</small>
          <small>Target: ${campaign.target} hours | Deadline: ${escapeHTML(campaign.deadline)}</small>
          <small>Status: ${escapeHTML(campaign.status)}</small>
          <small><a href="${escapeHTML(campaign.videoUrl)}" target="_blank" rel="noopener noreferrer">Open video</a></small>
        </div>
        <div>
          <button class="delete-btn" data-complete-campaign="${campaign.id}">Complete</button>
          <button class="delete-btn" data-delete-campaign="${campaign.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

$("campaignList").addEventListener("click", event => {
  const completeButton = event.target.closest("[data-complete-campaign]");
  const deleteButton = event.target.closest("[data-delete-campaign]");

  if (completeButton) {
    const campaign = campaigns.find(c => c.id === Number(completeButton.dataset.completeCampaign));
    if (campaign) campaign.status = "Completed";
  }

  if (deleteButton) {
    if (!confirm("Delete this campaign record?")) return;
    campaigns = campaigns.filter(c => c.id !== Number(deleteButton.dataset.deleteCampaign));
  }

  saveData();
  updateDashboard();
});

function renderReports() {
  const completed = campaigns.filter(c => c.status === "Completed").length;
  const active = campaigns.filter(c => c.status === "Active").length;

  $("reportContent").innerHTML = `
    <p>Total customers: ${customers.length}</p>
    <p>Total campaigns: ${campaigns.length}</p>
    <p>Active campaign records: ${active}</p>
    <p>Completed campaign records: ${completed}</p>
    <p><small>These are management records, not verified YouTube watch-time or views.</small></p>
  `;
}

function renderPanels() {
  const grid = $("panelGrid");

  grid.innerHTML = Array.from({ length: 50 }, (_, index) => `
    <article class="panel-card">
      <h3>Panel ${String(index + 1).padStart(2, "0")}</h3>
      <p>Campaign management space</p>
    </article>
  `).join("");
}

$("profileButton").addEventListener("click", () => {
  alert("WTC Administrator");
});

renderPanels();
updateDashboard();
