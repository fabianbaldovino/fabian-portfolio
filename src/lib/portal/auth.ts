"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { ADMIN_EMAIL, auth } from "./firebase";

export type AuthState =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; user: User; isAdmin: boolean; adminUnverified: boolean };

export function isAdminUser(u: User | null) {
  return !!u && u.email?.toLowerCase() === ADMIN_EMAIL && u.emailVerified;
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        if (!u) return setState({ status: "out" });
        const admin = u.email?.toLowerCase() === ADMIN_EMAIL;
        setState({ status: "in", user: u, isAdmin: admin && u.emailVerified, adminUnverified: admin && !u.emailVerified });
      }),
    [],
  );
  return state;
}
