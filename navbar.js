// ================================================================
// navbar.js — loads shared navbar.html + handles auth state swap
// ================================================================

import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { app } from "./firebase-init.js";

const auth = getAuth(app);
const db   = getFirestore(app);

// ── 1. Fetch and inject navbar.html ──────────────────────────────
async function loadNavbar() {
  const header = document.getElementById("site-header");
  if (!header) return;

  try {
    const res  = await fetch("navbar.html");
    const html = await res.text();
    header.innerHTML = html;
  } catch (e) {
    console.error("Failed to load navbar:", e);
    return;
  }

  initNavbarScripts();

  // ── 2. Auth state ─────────────────────────────────────────────
  onAuthStateChanged(auth, async (user) => {
    const loginBtn  = header.querySelector(".nav-login-btn");
    const profileEl = header.querySelector(".nav-profile");

    if (!user) {
      if (loginBtn)  loginBtn.style.display  = "";
      if (profileEl) profileEl.style.display = "none";
      return;
    }

    if (loginBtn)  loginBtn.style.display  = "none";
    if (profileEl) profileEl.style.display = "";

    const nameEl  = header.querySelector("#navUsername");
    const emailEl = header.querySelector("#navDropdownEmail");
    const avatar  = header.querySelector("#navAvatar");

    // ── 3. Fetch user data from Firestore ─────────────────────
    let role      = "customer";
    let firstname = "";
    let lastname  = "";
    let photoURL  = user.photoURL || "";

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        role      = data.role      || "customer";
        firstname = data.firstname || "";
        lastname  = data.lastname  || "";
        photoURL  = data.photoURL  || user.photoURL || "";
      }
    } catch (e) {
      console.warn("Could not fetch user role:", e);
    }

    // ── 4. Build initials ─────────────────────────────────────
    let initials = "";
    if (firstname || lastname) {
      initials = (firstname.charAt(0) + lastname.charAt(0)).toUpperCase();
    } else if (user.displayName) {
      const parts = user.displayName.trim().split(" ");
      initials = parts.length >= 2
        ? (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
        : parts[0].charAt(0).toUpperCase();
    } else {
      initials = user.email.charAt(0).toUpperCase();
    }

    // ── 5. Avatar — photo if available, else initials ─────────
    if (avatar) {
      if (photoURL) {
        avatar.innerHTML = `<img src="${photoURL}" alt="avatar"
          style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
      } else {
        avatar.textContent = initials;
      }
    }

    if (nameEl)  nameEl.textContent  = initials;
    if (emailEl) emailEl.textContent = user.email;

    // Full name in dropdown header
    const dropdownHeader = header.querySelector(".nav-dropdown-header");
    if (dropdownHeader && !dropdownHeader.querySelector(".nav-dropdown-fullname")) {
      const fullName = [firstname, lastname].filter(Boolean).join(" ")
        || user.displayName
        || user.email.split("@")[0];
      const nameDiv = document.createElement("div");
      nameDiv.className = "nav-dropdown-fullname";
      nameDiv.style.cssText = "font-size:0.88rem;font-weight:800;color:var(--text);margin-bottom:0.15rem;";
      nameDiv.textContent = fullName;
      dropdownHeader.prepend(nameDiv);
    }

    // ── 6. Role badge + show/hide role items ──────────────────
    const roleBadge     = header.querySelector("#navDropdownRole");
    const customerItems = header.querySelectorAll(".customer-only");
    const providerItems = header.querySelectorAll(".provider-only");

    if (roleBadge) {
      roleBadge.textContent = role === "provider" ? "⚙️ Provider" : "👤 Customer";
      roleBadge.className   = `nav-role-badge ${role}`;
    }

    customerItems.forEach(el => el.style.display = role === "customer" ? "" : "none");
    providerItems.forEach(el => el.style.display = role === "provider" ? "" : "none");

    // ── 7. Dropdown toggle ────────────────────────────────────
    const profileBtn = header.querySelector(".nav-profile-btn");
    const dropdown   = header.querySelector("#navDropdown");

    if (profileBtn && dropdown) {
      // Toggle on avatar click
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        profileBtn.setAttribute("aria-expanded", String(isOpen));
      });

      // Close when clicking anywhere outside the profile area
      document.addEventListener("click", (e) => {
        if (!profileBtn.contains(e.target) && !dropdown.contains(e.target)) {
          dropdown.classList.remove("open");
          profileBtn.setAttribute("aria-expanded", "false");
        }
      });

      // Close on Escape key
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          dropdown.classList.remove("open");
          profileBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    // ── 8. Logout ─────────────────────────────────────────────
    const logoutBtn = header.querySelector("#navLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
        window.location.href = "home.html";
      });
    }
  });
}

// ── Re-init hamburger + theme toggle after dynamic inject ─────────
function initNavbarScripts() {
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks   = document.querySelector(".nav-links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation(); // prevent document click from immediately closing it
      const open = navLinks.classList.toggle("active");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    // Close mobile menu when clicking outside
    document.addEventListener("click", (e) => {
      if (!menuToggle.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ── Theme toggle ──────────────────────────────────────────────
  const themeToggle = document.querySelector(".theme-toggle");
  if (themeToggle) {
    // Apply saved theme on load
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      const icon = themeToggle.querySelector(".toggle-icon");
      if (icon) icon.textContent = "☀️";
    }

    themeToggle.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      document.documentElement.setAttribute("data-theme", isDark ? "light" : "dark");
      localStorage.setItem("theme", isDark ? "light" : "dark");
      const icon = themeToggle.querySelector(".toggle-icon");
      if (icon) icon.textContent = isDark ? "🌙" : "☀️";
    });
  }
}

loadNavbar();