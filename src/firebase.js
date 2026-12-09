import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBKxCEQrygzE-JKxvxAk0gS7OvuTX4fZas",
  authDomain: "al-sat-3ba99.firebaseapp.com",
  projectId: "al-sat-3ba99",
  storageBucket: "al-sat-3ba99.firebasestorage.app", // Ana kovanız
  messagingSenderId: "950121931694",
  appId: "1:950121931694:web:b9f7db273e97c6854f9e3f",
  measurementId: "G-6F5XW85MVP"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);