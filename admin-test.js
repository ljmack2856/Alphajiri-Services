// ================================================================
// admin-test.js  —  DEV ONLY testing shortcut
// Adds a floating panel to fast-forward any job to any status
// Import on customer-dashboard.html and provider-dashboard.html
// REMOVE before production launch
// ================================================================

import { app } from "./firebase-init.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore, collection, query, where,
  getDocs, updateDoc, doc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const auth = getAuth(app);
const db   = getFirestore(app);

const ALL_STATUSES = [
  { value:"pending",         label:"⏳ Pending",            color:"#f59e0b" },
  { value:"accepted",        label:"✅ Accepted",           color:"#3b82f6" },
  { value:"price_set",       label:"💰 Price Set",          color:"#8b5cf6" },
  { value:"negotiating",     label:"🔄 Negotiating",        color:"#f59e0b" },
  { value:"agreed",          label:"🤝 Price Agreed",       color:"#10b981" },
  { value:"contract_sent",   label:"📄 Contract Sent",      color:"#6366f1" },
  { value:"customer_signed", label:"✍️ Customer Signed",   color:"#8b5cf6" },
  { value:"provider_signed", label:"✍️ Provider Signed",   color:"#8b5cf6" },
  { value:"fully_signed",    label:"📋 Fully Signed",       color:"#10b981" },
  { value:"payment_held",    label:"🔒 Payment Held",       color:"#06b6d4" },
  { value:"en_route",        label:"🚗 En Route",           color:"#8b5cf6" },
  { value:"arrived",         label:"📍 Arrived",            color:"#f59e0b" },
  { value:"in_progress",     label:"🔧 In Progress",        color:"#3b82f6" },
  { value:"done",            label:"✅ Done",               color:"#10b981" },
  { value:"released",        label:"🎉 Released",           color:"#10b981" },
  { value:"declined",        label:"❌ Declined",           color:"#ef4444" },
  { value:"dropped",         label:"🚫 Dropped",            color:"#ef4444" },
];

// ── Inject panel HTML + CSS ──────────────────────────────────────
function injectPanel() {
  const style = document.createElement("style");
  style.textContent = `
    #adminBtn {
      position: fixed; bottom: 80px; right: 16px; z-index: 99999;
      width: 48px; height: 48px; border-radius: 50%;
      background: linear-gradient(135deg, #7c3aed, #4f46e5);
      color: #fff; font-size: 1.3rem; border: none; cursor: pointer;
      box-shadow: 0 4px 20px rgba(124,58,237,0.5);
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.2s;
    }
    #adminBtn:hover { transform: scale(1.1); }
    #adminPanel {
      position: fixed; bottom: 140px; right: 16px; z-index: 99998;
      width: 320px; background: #0f172a; border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.1);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      display: none; flex-direction: column; overflow: hidden;
      max-height: 80vh;
    }
    #adminPanel.open { display: flex; }
    .adm-header {
      padding: 12px 16px; background: rgba(124,58,237,0.25);
      border-bottom: 1px solid rgba(255,255,255,0.08);
      display: flex; align-items: center; justify-content: space-between;
    }
    .adm-title { color: #c4b5fd; font-size: 0.78rem; font-weight: 800;
      text-transform: uppercase; letter-spacing: 0.1em; }
    .adm-badge { background: #7c3aed; color: #fff; font-size: 0.6rem;
      font-weight: 900; padding: 2px 7px; border-radius: 999px; }
    .adm-body { padding: 12px 14px; overflow-y: auto; flex: 1; }
    .adm-section { font-size: 0.68rem; font-weight: 800; color: #64748b;
      text-transform: uppercase; letter-spacing: 0.1em; margin: 10px 0 6px; }
    .adm-section:first-child { margin-top: 0; }
    #adminJobSelect {
      width: 100%; padding: 8px 10px; border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06); color: #e2e8f0;
      font-size: 0.82rem; margin-bottom: 4px; cursor: pointer;
    }
    #adminJobSelect option { background: #1e293b; color: #e2e8f0; }
    #adminCurrentStatus {
      font-size: 0.72rem; color: #94a3b8; margin-bottom: 10px;
      padding: 4px 8px; background: rgba(255,255,255,0.04);
      border-radius: 6px; border-left: 3px solid #7c3aed;
    }
    .adm-status-grid {
      display: grid; grid-template-columns: 1fr 1fr; gap: 5px;
      margin-bottom: 10px;
    }
    .adm-status-btn {
      padding: 6px 8px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.08);
      background: rgba(255,255,255,0.05); color: #cbd5e1;
      font-size: 0.72rem; font-weight: 700; cursor: pointer;
      text-align: left; transition: all 0.15s; line-height: 1.3;
    }
    .adm-status-btn:hover { background: rgba(124,58,237,0.3);
      border-color: rgba(124,58,237,0.5); color: #fff; }
    .adm-status-btn.current {
      background: rgba(16,185,129,0.2); border-color: #10b981;
      color: #34d399; cursor: default;
    }
    .adm-status-btn.danger:hover {
      background: rgba(239,68,68,0.2); border-color: #ef4444; color: #fca5a5;
    }
    .adm-extras { display: flex; flex-direction: column; gap: 5px; }
    .adm-extra-btn {
      padding: 7px 10px; border-radius: 7px; border: none;
      font-size: 0.75rem; font-weight: 700; cursor: pointer;
      text-align: left; transition: background 0.15s;
    }
    .adm-extra-btn.blue { background: rgba(37,99,235,0.2); color: #93c5fd; }
    .adm-extra-btn.blue:hover { background: rgba(37,99,235,0.35); }
    .adm-extra-btn.red  { background: rgba(239,68,68,0.15); color: #fca5a5; }
    .adm-extra-btn.red:hover  { background: rgba(239,68,68,0.28); }
    .adm-extra-btn.amber { background: rgba(245,158,11,0.15); color: #fcd34d; }
    .adm-extra-btn.amber:hover { background: rgba(245,158,11,0.28); }
    .adm-log {
      font-size: 0.68rem; color: #4ade80; background: rgba(0,0,0,0.3);
      border-radius: 6px; padding: 6px 8px; margin-top: 8px;
      min-height: 22px; border-left: 2px solid #10b981;
      font-family: monospace;
    }
    .adm-log.error { color: #f87171; border-left-color: #ef4444; }
    .adm-footer {
      padding: 8px 14px; border-top: 1px solid rgba(255,255,255,0.06);
      font-size: 0.65rem; color: #475569; text-align: center;
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "adminBtn";
  btn.title = "Admin Test Panel";
  btn.textContent = "🛠";
  document.body.appendChild(btn);

  const panel = document.createElement("div");
  panel.id = "adminPanel";
  panel.innerHTML = `
    <div class="adm-header">
      <span class="adm-title">🛠 Admin Test Panel</span>
      <span class="adm-badge">DEV ONLY</span>
    </div>
    <div class="adm-body">
      <div class="adm-section">Select Job</div>
      <select id="adminJobSelect">
        <option value="">— Loading jobs… —</option>
      </select>
      <div id="adminCurrentStatus">No job selected</div>

      <div class="adm-section">Fast-Forward Status</div>
      <div class="adm-status-grid" id="adminStatusGrid">
        ${ALL_STATUSES.map(s => `
          <button class="adm-status-btn ${['declined','dropped'].includes(s.value)?'danger':''}"
            data-status="${s.value}"
            onclick="adminSetStatus('${s.value}')">
            ${s.label}
          </button>`).join("")}
      </div>

      <div class="adm-section">Quick Actions</div>
      <div class="adm-extras">
        <button class="adm-extra-btn blue" onclick="adminSetAgreedPrice()">
          💰 Set agreed price (1000 test)
        </button>
        <button class="adm-extra-btn blue" onclick="adminSetProviderName()">
          👤 Set providerName if missing
        </button>
        <button class="adm-extra-btn amber" onclick="adminSimulateFullFlow()">
          ⚡ Full flow: pending → fully_signed
        </button>
        <button class="adm-extra-btn amber" onclick="adminSimulatePayFlow()">
          💳 Jump to: payment_held
        </button>
        <button class="adm-extra-btn red" onclick="adminDeleteJob()">
          🗑 Delete this job
        </button>
      </div>

      <div class="adm-log" id="adminLog">Ready</div>
    </div>
    <div class="adm-footer">Remove admin-test.js before going live</div>
  `;
  document.body.appendChild(panel);

  btn.addEventListener("click", () => panel.classList.toggle("open"));
  document.addEventListener("click", e => {
    if (!panel.contains(e.target) && e.target !== btn)
      panel.classList.remove("open");
  });
}

// ── Load jobs for current user ────────────────────────────────────
let jobs = [];
let selectedJobId = null;

async function loadJobs(user) {
  const sel = document.getElementById("adminJobSelect");
  try {
    const [asCustomer, asProvider] = await Promise.all([
      getDocs(query(collection(db,"requests"), where("customerUid","==",user.uid))),
      getDocs(query(collection(db,"requests"), where("providerUid","==",user.uid)))
    ]);
    const seen = new Set();
    jobs = [];
    [...asCustomer.docs, ...asProvider.docs].forEach(d => {
      if (!seen.has(d.id)) { seen.add(d.id); jobs.push({id:d.id,...d.data()}); }
    });
    jobs.sort((a,b) => (b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));

    if (!jobs.length) {
      sel.innerHTML = `<option value="">— No jobs found —</option>`;
      return;
    }
    sel.innerHTML = `<option value="">— Pick a job —</option>` +
      jobs.map(j => `<option value="${j.id}">[${j.status}] ${j.service||"Job"} · ${j.customerName||j.providerName||""}</option>`).join("");

    sel.addEventListener("change", () => {
      selectedJobId = sel.value;
      const job = jobs.find(j => j.id === selectedJobId);
      const statusEl = document.getElementById("adminCurrentStatus");
      if (job) {
        statusEl.textContent = `Status: ${job.status} · Price: KSh ${job.agreedPrice||job.providerPrice||"—"} · ID: ${job.id.slice(-6)}`;
        highlightCurrentStatus(job.status);
      } else {
        statusEl.textContent = "No job selected";
      }
    });
  } catch(e) {
    log("Error loading jobs: " + e.message, true);
  }
}

function highlightCurrentStatus(status) {
  document.querySelectorAll(".adm-status-btn").forEach(btn => {
    btn.classList.toggle("current", btn.dataset.status === status);
  });
}

// ── Actions ───────────────────────────────────────────────────────
window.adminSetStatus = async function(status) {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  try {
    const extra = {};
    // Auto-set required timestamps for each status
    if (status === "payment_held") extra.paidAt = serverTimestamp();
    if (status === "en_route")     extra.en_routeAt = serverTimestamp();
    if (status === "arrived")      extra.arrivedAt = serverTimestamp();
    if (status === "in_progress")  extra.in_progressAt = serverTimestamp();
    if (status === "done")         extra.doneAt = serverTimestamp();
    if (status === "released")     extra.releasedAt = serverTimestamp();
    if (["fully_signed","contract_sent"].includes(status)) {
      extra.customerSignedAt = serverTimestamp();
      extra.providerSignedAt = serverTimestamp();
    }

    await updateDoc(doc(db,"requests",selectedJobId), { status, ...extra });

    // Update local jobs array + dropdown
    const job = jobs.find(j => j.id === selectedJobId);
    if (job) job.status = status;
    const sel = document.getElementById("adminJobSelect");
    const opt = [...sel.options].find(o => o.value === selectedJobId);
    if (opt) opt.textContent = `[${status}] ${job?.service||"Job"} · ${job?.customerName||job?.providerName||""}`;
    highlightCurrentStatus(status);
    log(`✓ Status → ${status}`);
  } catch(e) {
    log("Error: " + e.message, true);
  }
};

window.adminSetAgreedPrice = async function() {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  const price = prompt("Set agreed price (KSh):", "1000");
  if (!price) return;
  await updateDoc(doc(db,"requests",selectedJobId), {
    agreedPrice: Number(price),
    providerPrice: Number(price),
    status: "agreed"
  });
  log(`✓ agreedPrice → KSh ${price}, status → agreed`);
};

window.adminSetProviderName = async function() {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  const job = jobs.find(j => j.id === selectedJobId);
  const name = prompt("Provider name:", job?.providerName || "Test Provider");
  if (!name) return;
  await updateDoc(doc(db,"requests",selectedJobId), { providerName: name });
  log(`✓ providerName → ${name}`);
};

window.adminSimulateFullFlow = async function() {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  await updateDoc(doc(db,"requests",selectedJobId), {
    status: "fully_signed",
    agreedPrice: 2000,
    providerPrice: 2000,
    customerSignedAt: serverTimestamp(),
    providerSignedAt: serverTimestamp(),
  });
  log("✓ Jumped to fully_signed · agreed price KSh 2,000");
  highlightCurrentStatus("fully_signed");
};

window.adminSimulatePayFlow = async function() {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  const job = jobs.find(j => j.id === selectedJobId);
  await updateDoc(doc(db,"requests",selectedJobId), {
    status: "payment_held",
    agreedPrice: job?.agreedPrice || 2000,
    providerNet: Math.round((job?.agreedPrice||2000) * 0.9),
    commission: Math.round((job?.agreedPrice||2000) * 0.1),
    commissionRate: 10,
    paidAt: serverTimestamp(),
    paymentId: `PAY-TEST-${Date.now()}`
  });
  log("✓ Jumped to payment_held · escrow active");
  highlightCurrentStatus("payment_held");
};

window.adminDeleteJob = async function() {
  if (!selectedJobId) { log("⚠ Select a job first", true); return; }
  if (!confirm("Delete this job permanently?")) return;
  const { deleteDoc } = await import(
    "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"
  );
  await deleteDoc(doc(db,"requests",selectedJobId));
  jobs = jobs.filter(j => j.id !== selectedJobId);
  selectedJobId = null;
  const sel = document.getElementById("adminJobSelect");
  [...sel.options].forEach(o => { if(o.selected) o.remove(); });
  document.getElementById("adminCurrentStatus").textContent = "Job deleted";
  log("✓ Job deleted");
};

function log(msg, isError = false) {
  const el = document.getElementById("adminLog");
  if (!el) return;
  el.textContent = msg;
  el.className = "adm-log" + (isError ? " error" : "");
}

// ── Bootstrap ─────────────────────────────────────────────────────
injectPanel();

// Wait for auth then load jobs
auth.onAuthStateChanged(user => {
  if (user) loadJobs(user);
});