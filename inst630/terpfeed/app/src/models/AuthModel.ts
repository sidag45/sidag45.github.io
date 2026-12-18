import { Observable } from "./Observable";
import { read, write, remove } from "./storage";
import type { AuthMode, User } from "./types";

const USER_KEY = "tf_user";
const ACCOUNTS_KEY = "tf_accounts";

export const UMD_EMAIL = /^[a-z0-9._%+-]+@(umd\.edu|terpmail\.umd\.edu)$/i;

export interface AuthFields {
  name: string;
  email: string;
  password: string;
}
export type AuthErrors = Partial<Record<keyof AuthFields, string>>;

export interface Validation {
  valid: boolean;
  errors: AuthErrors;
  values: { name: string; email: string };
}

export type AuthResult = { ok: true; user: User } | { ok: false; message: string };

/** The signed-in user and the accounts created in this browser.
    Prototype only: there is no server, and passwords are checked for format but not stored. */
export class AuthModel extends Observable {
  getUser(): User | null {
    return read<User | null>(USER_KEY, null);
  }

  isLoggedIn(): boolean {
    return this.getUser() !== null;
  }

  validate(fields: AuthFields, mode: AuthMode): Validation {
    const errors: AuthErrors = {};
    const name = fields.name.trim();
    const email = fields.email.trim().toLowerCase();
    const { password } = fields;

    if (mode === "signup") {
      if (!name) errors.name = "Enter your name.";
      else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
    }

    if (!email) errors.email = "Enter your UMD email.";
    else if (!UMD_EMAIL.test(email)) errors.email = "Use a UMD address ending in @umd.edu or @terpmail.umd.edu.";

    if (!password) errors.password = "Enter a password.";
    else if (mode === "signup" && (password.length < 8 || !/\d/.test(password))) {
      errors.password = "Use at least 8 characters, including a number.";
    }

    return { valid: Object.keys(errors).length === 0, errors, values: { name, email } };
  }

  signUp(values: { name: string; email: string }): AuthResult {
    if (this.findAccount(values.email)) {
      return { ok: false, message: "An account with this email already exists. Log in instead." };
    }
    const user: User = { name: values.name, email: values.email, joined: new Date().toISOString() };
    write(ACCOUNTS_KEY, [...this.accounts(), user]);
    this.setUser(user);
    return { ok: true, user };
  }

  logIn(email: string): AuthResult {
    const account = this.findAccount(email);
    if (!account) return { ok: false, message: "No account found for that email in this browser. Sign up first." };
    this.setUser(account);
    return { ok: true, user: account };
  }

  logOut(): void {
    remove(USER_KEY);
    this.notify();
  }

  private accounts(): User[] {
    return read<User[]>(ACCOUNTS_KEY, []);
  }

  private findAccount(email: string): User | undefined {
    return this.accounts().find((a) => a.email === email);
  }

  private setUser(user: User): void {
    write(USER_KEY, user);
    this.notify();
  }
}
