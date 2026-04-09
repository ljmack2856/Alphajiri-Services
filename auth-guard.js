import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { app } from "./firebase-init.js";

const auth = getAuth(app);

export function requireAuth(e) {
  const user = auth.currentUser;

  if (!user) {
    e.preventDefault();
    window.location.href = "login.html";
  }
}