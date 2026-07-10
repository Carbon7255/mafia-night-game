import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBZbzVsL1j7JrbtlZxwDE3TCd0T9DrMlok",
  authDomain: "mafia-companion-7255.firebaseapp.com",
  projectId: "mafia-companion-7255",
  storageBucket: "mafia-companion-7255.firebasestorage.app",
  messagingSenderId: "415960013503",
  appId: "1:415960013503:web:25ee0c0f6a7fa651bec40a",
  measurementId: "G-KNGFCJR6RV"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);

export default app;