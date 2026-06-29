import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCTmY97-S95cgiB8fwC2Cq05reJ66_9bW4",
  authDomain: "invoice-generator-6e107.firebaseapp.com",
  projectId: "invoice-generator-6e107",
  storageBucket: "invoice-generator-6e107.firebasestorage.app",
  messagingSenderId: "652763055422",
  appId: "1:652763055422:web:d383c39cfa99947242986f",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);