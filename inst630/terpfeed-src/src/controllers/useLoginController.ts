import { useEffect, useState } from "react";
import { auth } from "../models";
import type { AuthErrors, AuthFields } from "../models/AuthModel";
import type { AuthMode } from "../models/types";
import { go, param, replace, safeNext } from "./browser";

/** Sign up / log in form: mode, field values, validation and submitting. */
export function useLoginController() {
  const next = safeNext(param("next"));
  // Checked once on arrival; signing up on this page must not trigger the "already in" redirect.
  const [alreadyIn] = useState(() => auth.isLoggedIn());
  const [mode, setModeState] = useState<AuthMode>(param("mode") === "login" ? "login" : "signup");
  const [values, setValues] = useState<AuthFields>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<AuthErrors>({});
  const [status, setStatus] = useState<string | null>(null);
  const [focusErrorToken, setFocusErrorToken] = useState(0);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (alreadyIn) replace(next ?? "feed.html");
  }, [alreadyIn, next]);

  return {
    hidden: alreadyIn,
    mode,
    values,
    errors,
    status,
    /** Changes whenever the view should move focus to the first field with an error. */
    focusErrorToken,
    setMode(m: AuthMode) {
      setModeState(m);
      setErrors({});
      setStatus(null);
    },
    change(field: keyof AuthFields, value: string) {
      setValues((v) => ({ ...v, [field]: value }));
    },
    /** Re-check the form when the student leaves a field they've typed in. */
    blur(field: keyof AuthFields) {
      if (values[field]) setErrors(auth.validate(values, mode).errors);
    },
    submit() {
      setStatus(null);
      const check = auth.validate(values, mode);
      setErrors(check.errors);
      if (!check.valid) {
        setFocusErrorToken((n) => n + 1);
        return;
      }
      const result = mode === "signup" ? auth.signUp(check.values) : auth.logIn(check.values.email);
      if (!result.ok) {
        setStatus(result.message);
        return;
      }
      go(mode === "signup" ? "onboarding.html" : (next ?? "feed.html"));
    },
  };
}
