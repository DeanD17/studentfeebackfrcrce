import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAkrLBv_SZ0UcQgfVMVI-8tTSNe1fl9ovA",
  authDomain: "feedback-managmentfrcrce.firebaseapp.com",
  projectId: "feedback-managmentfrcrce",
  storageBucket: "feedback-managmentfrcrce.firebasestorage.app",
  messagingSenderId: "61270218979",
  appId: "1:61270218979:web:2fc2e440076ffb7b6bcdd6"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
