import { useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";

export default function AuthForm({ onAuth }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post(`/auth/${mode}`, { email, password });
      onAuth(response.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || t("Could not complete that request.")
      );
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setError("");
  }

  return (
    <section aria-labelledby="auth-heading">
      <h2 id="auth-heading">
        {mode === "login" ? t("Log in") : t("Create an account")}
      </h2>

      <form onSubmit={submit}>
        <label htmlFor="auth-email">{t("Email")}</label>
        <input
          id="auth-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label htmlFor="auth-password">{t("Password")}</label>
        <input
          id="auth-password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading
            ? t("Please wait...")
            : mode === "login"
              ? t("Log in")
              : t("Create account")}
        </button>
      </form>

      <button type="button" onClick={switchMode}>
        {mode === "login"
          ? t("Need an account? Sign up")
          : t("Already registered? Log in")}
      </button>
    </section>
  );
}
