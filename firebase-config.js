import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
const firebaseConfig = {
  apiKey: "AIzaSyALjYA6auRU1EVnNxyzKg_HLAgBmCSsh9s",
  authDomain: "mppa-maganghub-portal.firebaseapp.com",
  projectId: "mppa-maganghub-portal",
  storageBucket: "mppa-maganghub-portal.firebasestorage.app",
  messagingSenderId: "201409666212",
  appId: "1:201409666212:web:e9de44b5ffe28e34f3da31"
};
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
