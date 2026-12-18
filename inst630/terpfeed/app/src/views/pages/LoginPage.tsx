import { useEffect, useRef } from "react";
import type { ChangeEvent } from "react";
import { useLoginController } from "../../controllers/useLoginController";
import type { AuthFields } from "../../models/AuthModel";

export function LoginPage() {
  const c = useLoginController();
  const formRef = useRef<HTMLFormElement>(null);
  const signup = c.mode === "signup";

  // After a failed submit, move focus to the first field with an error.
  useEffect(() => {
    if (c.focusErrorToken) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [c.focusErrorToken]);

  if (c.hidden) return null;

  const field = (name: keyof AuthFields) => ({
    id: name,
    name,
    value: c.values[name],
    "aria-invalid": c.errors[name] ? true : false,
    onChange: (e: ChangeEvent<HTMLInputElement>) => c.change(name, e.target.value),
    onBlur: () => c.blur(name),
  });

  return (
    <div className="container">
      <div className="auth-wrap">
        <h1 className="title-lg">{signup ? "Create your feed" : "Welcome back"}</h1>
        <p className="muted">
          {signup
            ? "Sign up with your UMD email to follow classes, clubs and teams."
            : "Log in with the UMD email you signed up with."}
        </p>

        <div className="tabs" role="tablist" aria-label="Account">
          <button role="tab" aria-selected={signup} aria-controls="auth-form" onClick={() => c.setMode("signup")}>
            Sign up
          </button>
          <button role="tab" aria-selected={!signup} aria-controls="auth-form" onClick={() => c.setMode("login")}>
            Log in
          </button>
        </div>

        <form
          id="auth-form"
          className="card"
          noValidate
          ref={formRef}
          onSubmit={(e) => {
            e.preventDefault();
            c.submit();
          }}
        >
          <div className="form-status form-status--error" role="alert" hidden={!c.status}>
            {c.status}
          </div>

          {signup && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input {...field("name")} type="text" autoComplete="name" aria-describedby="name-error" />
              <div className="field__error" id="name-error">
                {c.errors.name}
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="email">UMD email</label>
            <input
              {...field("email")}
              type="email"
              autoComplete="email"
              placeholder="you@terpmail.umd.edu"
              aria-describedby="email-hint email-error"
            />
            <div className="field__hint" id="email-hint">
              Must end in @umd.edu or @terpmail.umd.edu
            </div>
            <div className="field__error" id="email-error">
              {c.errors.email}
            </div>
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              {...field("password")}
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              aria-describedby="password-hint password-error"
            />
            <div className="field__hint" id="password-hint" hidden={!signup}>
              At least 8 characters, including a number
            </div>
            <div className="field__error" id="password-error">
              {c.errors.password}
            </div>
          </div>

          <button className="btn btn--primary btn--block" type="submit">
            {signup ? "Sign up" : "Log in"}
          </button>
          <p className="field__hint form-note">
            Prototype: your account is saved only in this browser. Don't reuse a real password.
          </p>
        </form>
      </div>
    </div>
  );
}
