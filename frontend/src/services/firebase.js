/**
 * Firebase client configuration – Firestore.
 */

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC8UdC8OSICLclIeym-RcTYUHqyugni4pk",
  authDomain: "anpr-6fcba.firebaseapp.com",
  projectId: "anpr-6fcba",
  storageBucket: "anpr-6fcba.firebasestorage.app",
  messagingSenderId: "253786060477",
  appId: "1:253786060477:web:9d06baa2822aacc25fa9d4",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export default app;
