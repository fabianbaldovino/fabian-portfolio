"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

/**
 * Projeto Firebase da área do cliente (plano gratuito Spark).
 * Estes valores são públicos por natureza (vão para o navegador); quem protege
 * os dados são as regras em firestore.rules, publicadas no projeto.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyCkkHDP8aN15DoJJpbN6XFpajVD2NWGQAA",
  authDomain: "fabian-area-do-cliente.firebaseapp.com",
  projectId: "fabian-area-do-cliente",
  storageBucket: "fabian-area-do-cliente.firebasestorage.app",
  messagingSenderId: "136306368173",
  appId: "1:136306368173:web:f701a0a9baf942cd1f7024",
};

/** A conta do Fabian. Só ela, com o e-mail confirmado, abre o painel. */
export const ADMIN_EMAIL = "contato@fabian.art.br";

export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = "pt-BR";
export const db = getFirestore(app);

/** Só em testes locais: NEXT_PUBLIC_FIREBASE_EMULATOR=1 usa os emuladores do Firebase. */
const EMU = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
const connected = globalThis as { __portalEmu?: boolean };
if (EMU && !connected.__portalEmu) {
  connected.__portalEmu = true;
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

/**
 * Segunda instância só para cadastrar clientes: criar uma conta pela instância
 * principal trocaria a sessão do Fabian pela do cliente novo.
 */
export function inviteApp(): FirebaseApp {
  return getApps().find((a) => a.name === "convite") ?? initializeApp(firebaseConfig, "convite");
}

export function inviteAuth(): Auth {
  const a = getAuth(inviteApp());
  a.languageCode = "pt-BR";
  if (EMU && !a.emulatorConfig) connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  return a;
}
