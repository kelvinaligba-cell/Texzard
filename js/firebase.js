// Import Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";

import {
    getAuth
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

import {
    getFirestore
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";


// Your Firebase Configuration
const firebaseConfig = {

   apiKey: "AIzaSyCr86P8suIJcOQyVgtq1PwvQSWL5LARXGA",

authDomain: "texzard.firebaseapp.com",

projectId: "texzard",

storageBucket: "texzard.firebasestorage.app",

messagingSenderId: "336470792247",

appId: "1:336470792247:web:12f758371ec57dd17207b2"

};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Authentication
const auth = getAuth(app);

// Firestore Database
const db = getFirestore(app);

// Export everything
export { auth, db };