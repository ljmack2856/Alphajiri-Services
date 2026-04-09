// ================================================================
// firebase-init.js — ONE place Firebase is initialized
// Import this in auth.js and navbar.js — never call initializeApp twice
// ================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";

const firebaseConfig = {
  apiKey:            "AIzaSyDwqm7yyjuGy3oQJRbpzvO9ArykXd2LdOM",
  authDomain:        "alphajiriservices-dc0c9.firebaseapp.com",
  projectId:         "alphajiriservices-dc0c9",
  storageBucket:     "alphajiriservices-dc0c9.firebasestorage.app",
  messagingSenderId: "425171669080",
  appId:             "1:425171669080:web:b4f55bb8c16ea22abeba2d",
  measurementId:     "G-D5QVLGLTYX"
};

export const app = initializeApp(firebaseConfig);