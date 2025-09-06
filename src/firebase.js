// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCkHgUFvPBsN_tqQkW63Do-6TQKd1aASSU",
  authDomain: "mi-sistema-pos-9e775.firebaseapp.com",
  projectId: "mi-sistema-pos-9e775",
  storageBucket: "mi-sistema-pos-9e775.firebasestorage.app",
  messagingSenderId: "353705549311",
  appId: "1:353705549311:web:028c3694e462730dec9bca"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);

// Inicializa servicios
const db = getFirestore(app);
const auth = getAuth(app);

// Exporta para usar en toda la app
export { app, db, auth };