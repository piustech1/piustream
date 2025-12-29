import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, FacebookAuthProvider } from "firebase/auth";
import { getDatabase } from "firebase/database";

export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();

const firebaseConfig = {
  apiKey: "AIzaSyA9or1K0pHEqVvruDQKc14cJ4clyAcv5uo",
  authDomain: "munnowatchprime.firebaseapp.com",
  databaseURL: "https://munnowatchprime-default-rtdb.firebaseio.com",
  projectId: "munnowatchprime",
  storageBucket: "munnowatchprime.appspot.com",
  messagingSenderId: "801919227631",
  appId: "1:801919227631:web:aba213143c0607153a6d1a"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);
export default app;
