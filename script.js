// ======================================
// WTC DASHBOARD - PUBLIC + ADMIN SYSTEM
// ======================================

const SUPABASE_URL = "https://wepodqpfucuxdouqpgnk.supabase.co";
const SUPABASE_KEY = "sb_publishable_KL-VhgRQoJgbE7SoQ0lGZQ_bEByoIcr";

let db = null;
let customers = [];
let campaigns = [];
let currentUser = null;
let navigationReady = false;

const $ = (id) => document.getElementById(id);

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function notify(message) {
  alert(message);
}

function showPublicPage() {
  if ($("publicPage")) $("publicPage").style.display = "block";
  if ($("adminApp")) $("adminApp").style.display = "none";

  const login = $("wtcLoginScreen");
  if (login) login.remove();
}

function createLoginScreen() {
  if ($("wtcLoginScreen")) return;

  const screen = document.createElement("div");
  screen.id = "wtcLoginScreen";
  screen.style.cssText = `
    position:fixed;inset:0;z-index:99999;
    display:flex;align-items:center;justify-content:center;
    padding:20px;background:#080808;color:white;
    font-family:Arial,sans-serif;
  `;

  screen.innerHTML = `
    <div style="width:100%;max-width:390px;background:#151515;
      border:1px solid #8d1515;border-radius:15px;padding:28px;
      box-shadow:0 0 35px #8d151544">

      <h2 style="text-align:center;color:#ff3030;margin-top:0">
        WTC ADMIN LOGIN
      </h2>

      <p style="text-align:center;color:#aaa">
        Sign in to your private dashboard
      </p>

      <input id="wtcEmail" type="email" placeholder="Admin email"
        style="box-sizing:border-box;width:100%;padding:13px;margin:8px 0;
        background:#222;color:white;border:1px solid #444;border-radius:7px">

      <input id="wtcPassword" type="password" placeholder="Password"
        style="box-sizing:border-box;width:100%;padding:13px;margin:8px 0;
        background:#222;color:white;border:1px solid #444;border-radius:7px">

      <button id="wtcLoginBtn"
        style="width:100%;padding:13px;margin-top:12px;
        background:#c91d25;color:white;border:0;border-radius:7px;
        font-weight:bold;cursor:pointer">
        LOGIN
      </button>

      <button id="wtcCancelBtn"
        style="width:100%;padding:13px;margin-top:9px;
        background:#292929;color:white;border:1px solid #555;
        border-radius:7px;cursor:pointer">
        CANCEL
      </button>

      <p id="wtcAuthMessage"
        style="color:#ff7777;text-align:center;font-size:13px">
      </p>
    </div>
  `;

  document.body.appendChild(screen);

  $("wtcLoginBtn").onclick = signIn;
  $("wtcCancelBtn").onclick = showPublicPage;
}

async function signIn() {
  const email = $("wtcEmail").value.trim();
  const password = $("wtcPassword").value;
  const message = $("wtcAuthMessage");

  if (!email || !password) {
    message.textContent = "Email aur password enter karo.";
    return;
  }

  $("wtcLoginBtn").disabled = true;
  message.textContent = "Logging in...";

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  $("wtcLoginBtn").disabled = false;

  if (error) {
    message.textContent = error.message;
  }
}

async function loadRecords() {
  const customerResult = await db
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false });

  const campaignResult = await db
    .from("campaigns")
    .select("*")
    .order("created_at", { ascending: false });

  if (customerResult.error) {
    notify("Customers load nahi hue: " + customerResult.error.message);
    return;
  }

  if (campaignResult.error) {
    notify("Campaigns load nahi hue: " + campaignResult.error.message);
    return;
  }

  customers = customerResult.data || [];
  campaigns = campaignResult.data || [];

  renderEverything();
}

function renderEverything() {
  renderCustomers();
  renderCampaigns();
  renderDashboard();
  renderCustomerOptions();
  renderReports();
  renderPanels();
}

function renderDashboard() {
  if ($("totalCustomers")) {
    $("totalCustomers").textContent = customers.length;
  }

  if ($("totalCampaigns")) {
    $("totalCampaigns").textContent = campaigns.length;
  }

  if ($("completedCampaigns")) {
    $("completedCampaigns").textContent =
      campaigns.filter(c => c.status === "Completed").length;
  }

  if ($("currentDate")) {
    $("currentDate").textContent = new Date().toLocaleDateString();
  }

  if ($("recentActivity")) {
    const recent = campaigns.slice(0, 5);

    $("recentActivity").innerHTML = recent.length
      ? recent.map(c =>
          `<p>${safe(c.title)} — ${safe(c.status)}</p>`
        ).join("")
      : "<p>No campaigns yet.</p>";
  }
}

function renderCustomers() {
  const container = $("customerList");
  if (!container) return;

  container.innerHTML = customers.length
    ? customers.map(c => `
      <div class="list-item">
        <strong>${safe(c.name)}</strong>
        <span>${safe(c.email || "")}</span>
        <button data-delete-customer="${safe(c.id)}">Delete</button>
      </div>
    `).join("")
    : "<p>No customers added yet.</p>";

  container.querySelectorAll("[data-delete-customer]").forEach(button => {
    button.onclick = () => deleteCustomer(button.dataset.deleteCustomer);
  });
}

function renderCustomerOptions() {
  const select = $("campaignCustomer");
  if (!select) return;

  const previous = select.value;

  select.innerHTML =
    '<option value="">Select customer</option>' +
    customers.map(c =>
      `<option value="${safe(c.id)}">${safe(c.name)}</option>`
    ).join("");

  if (customers.some(c => c.id === previous)) {
    select.value = previous;
  }
}

function renderCampaigns() {
  const container = $("campaignList");
  if (!container) return;

  container.innerHTML = campaigns.length
    ? campaigns.map(c => `
      <div class="list-item">
        <strong>${safe(c.title)}</strong>
        <p>Target: ${safe(c.target_hours)} hours</p>
        <p>Status: ${safe(c.status)}</p>

        <a href="${safe(c.video_url)}" target="_blank"
          rel="noopener noreferrer">
          Open video link
        </a>

        <div style="margin-top:8px">
          <button data-complete-campaign="${safe(c.id)}">
            Mark completed
          </button>

          <button data-delete-campaign="${safe(c.id)}">
            Delete
          </button>
        </div>
      </div>
    `).join("")
    : "<p>No campaigns added yet.</p>";

  container.querySelectorAll("[data-complete-campaign]").forEach(button => {
    button.onclick = () =>
      updateCampaignStatus(button.dataset.completeCampaign);
  });

  container.querySelectorAll("[data-delete-campaign]").forEach(button => {
    button.onclick = () =>
      deleteCampaign(button.dataset.deleteCampaign);
  });
}

function renderReports() {
  const container = $("reportContent");
  if (!container) return;

  const completed =
    campaigns.filter(c => c.status === "Completed").length;

  const active =
    campaigns.filter(c => c.status === "Active").length;

  container.innerHTML = `
    <p>Total customers: ${customers.length}</p>
    <p>Total campaigns: ${campaigns.length}</p>
    <p>Active campaigns: ${active}</p>
    <p>Completed campaigns: ${completed}</p>
    <p>Campaign records are not verified YouTube watch hours.</p>
  `;
}

function renderPanels() {
  const container = $("panelGrid");
  if (!container) return;

  container.innerHTML = Array.from({ length: 50 }, (_, index) => `
    <div class="panel-card">
      <strong>Panel ${index + 1}</strong>
      <p>Management panel</p>
      <span>Not configured</span>
    </div>
  `).join("");
}

async function addCustomer(event) {
  event.preventDefault();

  const name = $("customerName")?.value.trim();
  const email = $("customerEmail")?.value.trim();

  if (!name) return notify("Customer name enter karo.");

  const { error } = await db.from("customers").insert({
    name,
    email: email || null
  });

  if (error) return notify(error.message);

  $("customerForm").reset();
  await loadRecords();
}

async function addCampaign(event) {
  event.preventDefault();

  const title = $("campaignTitle")?.value.trim();
  const customerId = $("campaignCustomer")?.value || null;
  const videoUrl = $("videoUrl")?.value.trim();
  const targetHours = Number($("campaignTarget")?.value);
  const deadline = $("campaignDeadline")?.value || null;

  if (
    !title ||
    !videoUrl ||
    !Number.isFinite(targetHours) ||
    targetHours <= 0
  ) {
    return notify("Campaign title, video URL aur valid target hours enter karo.");
  }

  try {
    new URL(videoUrl);
  } catch {
    return notify("Valid video URL enter karo.");
  }

  const { error } = await db.from("campaigns").insert({
    title,
    customer_id: customerId,
    video_url: videoUrl,
    target_hours: targetHours,
    deadline,
    status: "Active"
  });

  if (error) return notify(error.message);

  $("campaignForm").reset();
  await loadRecords();
}

async function deleteCustomer(id) {
  if (!confirm("Is customer ko delete karna hai?")) return;

  const { error } = await db
    .from("customers")
    .delete()
    .eq("id", id);

  if (error) return notify(error.message);

  await loadRecords();
}

async function deleteCampaign(id) {
  if (!confirm("Is campaign ko delete karna hai?")) return;

  const { error } = await db
    .from("campaigns")
    .delete()
    .eq("id", id);

  if (error) return notify(error.message);

  await loadRecords();
}

async function updateCampaignStatus(id) {
  const { error } = await db
    .from("campaigns")
    .update({ status: "Completed" })
    .eq("id", id);

  if (error) return notify(error.message);

  await loadRecords();
}

function setupNavigation() {
  if (navigationReady) return;
  navigationReady = true;

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      const page = button.dataset.page;

      document.querySelectorAll(".page").forEach(section => {
        section.style.display = "none";
      });

      const target = $(page);
      if (target) target.style.display = "block";

      document.querySelectorAll("[data-page]").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
    });
  });
}

function showDashboard() {
  const login = $("wtcLoginScreen");
  if (login) login.remove();

  if ($("publicPage")) $("publicPage").style.display = "none";
  if ($("adminApp")) $("adminApp").style.display = "block";

  document.querySelectorAll(".page").forEach(section => {
    section.style.display = "none";
  });

  if ($("dashboard")) $("dashboard").style.display = "block";

  setupNavigation();
}

async function startApp() {
  showPublicPage();

  if (
    !SUPABASE_URL.startsWith("https://") ||
    !SUPABASE_KEY ||
    SUPABASE_KEY === "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
  ) {
    alert("script.js mein apni Supabase Publishable API Key paste karo.");
    return;
  }

  try {
    if (!window.supabase?.createClient) {
      const script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

      document.head.appendChild(script);

      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () =>
          reject(new Error("Supabase library load nahi hui."));
      });
    }

    db = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

    if ($("adminLoginButton")) {
      $("adminLoginButton").addEventListener("click", () => {
        createLoginScreen();
      });
    }

    if ($("customerForm")) {
      $("customerForm").addEventListener("submit", addCustomer);
    }

    if ($("campaignForm")) {
      $("campaignForm").addEventListener("submit", addCampaign);
    }

    if ($("profileButton")) {
      $("profileButton").addEventListener("click", async () => {
        if (confirm("Logout karna hai?")) {
          await db.auth.signOut();
        }
      });
    }

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session) {
      currentUser = data.session.user;
      showDashboard();
      await loadRecords();
    }

    db.auth.onAuthStateChange((event, session) => {
      if (session) {
        currentUser = session.user;
        showDashboard();

        setTimeout(() => loadRecords(), 0);
      } else {
        currentUser = null;
        customers = [];
        campaigns = [];
        showPublicPage();
      }
    });

  } catch (error) {
    console.error(error);
    alert("App start nahi hua: " + error.message);
  }
}

document.addEventListener("DOMContentLoaded", startApp);
