// ================================================================
// auth.js — Firebase Authentication & Firestore
// ================================================================

import { app } from "./firebase-init.js";

import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const analytics      = getAnalytics(app);
const auth           = getAuth(app);
const db             = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// ================================================================
// AUTH STATE GUARD
// ================================================================
onAuthStateChanged(auth, async (user) => {
  const path           = window.location.pathname;
  const onAuthPage     = path.includes("login") || path.includes("register-form");
  const onProviderDash = path.includes("provider-dashboard");
  const onCustomerDash = path.includes("customer-dashboard");

  // Already logged in — don't let them see login/register pages
  if (user && onAuthPage) {
    const snap = await getDoc(doc(db, "users", user.uid));
    const role = snap.exists() ? (snap.data().role || "customer") : "customer";
    window.location.href = role === "provider" ? "provider-dashboard.html" : "home.html";
    return;
  }

  // Not logged in — protect dashboards
  if (!user && (onProviderDash || onCustomerDash)) {
    window.location.href = "login.html";
    return;
  }

  // Logged in but wrong role — protect provider dashboard from customers
  if (user && onProviderDash) {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists() && snap.data().role !== "provider") {
        window.location.href = "home.html";
      }
    } catch (e) {
      console.warn("Role check failed:", e);
    }
  }

  // Logged in but wrong role — protect customer dashboard from providers
  if (user && onCustomerDash) {
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists() && snap.data().role !== "customer") {
        window.location.href = "provider-dashboard.html";
      }
    } catch (e) {
      console.warn("Role check failed:", e);
    }
  }
});

// ================================================================
// DOM READY
// ================================================================
document.addEventListener("DOMContentLoaded", () => {

  // --------------------------------------------------------------
  // TOGGLE: signup view <-> login view (login.html)
  // --------------------------------------------------------------
  const signupView    = document.getElementById("signup-view");
  const loginView     = document.getElementById("login-view");
  const showLoginBtn  = document.getElementById("show-login");
  const showSignupBtn = document.getElementById("show-signup");

  if (showLoginBtn) {
    showLoginBtn.addEventListener("click", (e) => {
      e.preventDefault();
      signupView.style.display = "none";
      loginView.style.display  = "block";
    });
  }
  if (showSignupBtn) {
    showSignupBtn.addEventListener("click", (e) => {
      e.preventDefault();
      loginView.style.display  = "none";
      signupView.style.display = "block";
    });
  }

  // --------------------------------------------------------------
  // GOOGLE SIGN-IN (login.html)
  // --------------------------------------------------------------
  const googleBtn = document.querySelector(".google-btn");

  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        const user   = result.user;

        const snap = await getDoc(doc(db, "users", user.uid));

        if (!snap.exists()) {
          await setDoc(doc(db, "users", user.uid), {
            firstname: user.displayName?.split(" ")[0] || "",
            lastname:  user.displayName?.split(" ").slice(1).join(" ") || "",
            email:     user.email,
            photoURL:  user.photoURL || "",
            role:      "customer",
            createdAt: new Date()
          });
        }

        const role = snap.exists() ? (snap.data().role || "customer") : "customer";
        window.location.href = role === "provider" ? "provider-dashboard.html" : "home.html";

      } catch (error) {
        showError("loginError", friendlyError(error.code));
        console.error(error);
      }
    });
  }

  // --------------------------------------------------------------
  // EMAIL / PASSWORD LOGIN (login.html)
  // --------------------------------------------------------------
  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email    = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;

      try {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const snap = await getDoc(doc(db, "users", credential.user.uid));
        const role = snap.exists() ? (snap.data().role || "customer") : "customer";

        window.location.href = role === "provider" ? "provider-dashboard.html" : "home.html";

      } catch (error) {
        showError("loginError", friendlyError(error.code));
        console.error(error);
      }
    });
  }

  // --------------------------------------------------------------
  // FORGOT PASSWORD (login.html)
  // --------------------------------------------------------------
  const forgotBtn = document.getElementById("forgotPassword");

  if (forgotBtn) {
    forgotBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail")?.value.trim();
      if (!email) {
        showError("loginError", "Enter your email address above first.");
        return;
      }
      try {
        await sendPasswordResetEmail(auth, email);
        showSuccess("loginError", "Reset link sent! Check your inbox.");
      } catch (error) {
        showError("loginError", friendlyError(error.code));
      }
    });
  }

  // --------------------------------------------------------------
  // REGISTER (register-form.html)
  // --------------------------------------------------------------
  const registerForm = document.getElementById("registerForm");

  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const firstname = document.getElementById("firstname").value.trim();
      const lastname  = document.getElementById("lastname").value.trim();
      const dob       = document.getElementById("dob").value;
      const county    = document.getElementById("county").value;
      const email     = document.getElementById("email").value.trim();
      const password  = document.getElementById("password").value;

      const roleEl = document.getElementById("role");
      const role   = roleEl ? roleEl.value : "customer";

      if (!county) {
        showError("registerError", "Please select your county.");
        return;
      }
      if (password.length < 6) {
        showError("registerError", "Password must be at least 6 characters.");
        return;
      }

      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          firstname, lastname, dob, county, email,
          role,
          createdAt: new Date(),
          ...(role === "provider" && {
            status:          "offline",
            bio:             "",
            category:        "",
            rate:            "",
            location:        county,
            profileComplete: false
          })
        });

        window.location.href = role === "provider" ? "provider-dashboard.html" : "home.html";

      } catch (error) {
        showError("registerError", friendlyError(error.code));
        console.error(error);
      }
    });
  }

  // --------------------------------------------------------------
  // DYNAMIC SERVICES from Firestore (services.html)
  // --------------------------------------------------------------
  const container = document.getElementById("servicesContainer");
  const params    = new URLSearchParams(window.location.search);
  const category  = params.get("category");

  if (container && category) {
    container.innerHTML = "<p>Loading services...</p>";

    const q = query(collection(db, "services"), where("category", "==", category));

    getDocs(q)
      .then((snapshot) => {
        container.innerHTML = "";
        if (snapshot.empty) {
          container.innerHTML = "<p>No services found in this category.</p>";
          return;
        }
        snapshot.forEach((docSnap) => {
          const s = docSnap.data();
          container.innerHTML += `
            <div class="service-card">
              <img src="${s.imageURL || 'images/placeholder.jpg'}"
                   alt="${s.name}"
                   onerror="this.src='images/placeholder.jpg'">
              <h3>${s.name}</h3>
              <p>${s.location}</p>
              <span>⭐ ${s.rating ?? "N/A"}</span>
            </div>
          `;
        });
      })
      .catch((err) => {
        container.innerHTML = "<p>Failed to load services. Try again later.</p>";
        console.error("Firestore error:", err);
      });
  }

}); // end DOMContentLoaded

// ================================================================
// HELPERS
// ================================================================
function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) { el.textContent = message; el.style.color = "red"; el.style.display = "block"; }
}

function showSuccess(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) { el.textContent = message; el.style.color = "green"; el.style.display = "block"; }
}

function friendlyError(code) {
  const errors = {
    "auth/user-not-found":         "No account found with this email.",
    "auth/wrong-password":         "Incorrect password. Try again.",
    "auth/email-already-in-use":   "This email is already registered. Try logging in.",
    "auth/weak-password":          "Password must be at least 6 characters.",
    "auth/invalid-email":          "Please enter a valid email address.",
    "auth/too-many-requests":      "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "auth/popup-closed-by-user":   "Google sign-in was cancelled.",
    "auth/invalid-credential":     "Email or password is incorrect."
  };
  return errors[code] || "Something went wrong. Please try again.";
}