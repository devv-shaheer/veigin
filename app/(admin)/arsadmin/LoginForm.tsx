"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./login-action";

const initialState: LoginState = { error: "" };

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);
  return (
    <form action={action} className="admin-shell__login-form">
      <div className="space-y-5">
        <div className="admin-shell__form-group">
          <label htmlFor="email" className="admin-shell__label">Email</label>
          <input
            type="email"
            name="email"
            id="email"
            autoComplete="username"
            required
            className="admin-shell__input"
            placeholder="admin@veigin.pk"
          />
        </div>
        <div className="admin-shell__form-group">
          <label htmlFor="password" className="admin-shell__label">Password</label>
          <input
            type="password"
            name="password"
            id="password"
            autoComplete="current-password"
            required
            className="admin-shell__input"
            placeholder="Password"
          />
        </div>
        {state.error && <p role="alert" className="text-sm" style={{ color: "var(--admin-crimson)" }}>{state.error}</p>}
        <button type="submit" disabled={pending} className="admin-shell__btn admin-shell__btn--primary w-full py-3 mt-2 disabled:opacity-60">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </div>
    </form>
  );
}
