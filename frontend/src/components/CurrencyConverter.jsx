import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";

export default function CurrencyConverter() {
  const { t } = useTranslation();
  const [base, setBase] = useState("USD");
  const [target, setTarget] = useState("EUR");
  const [amount, setAmount] = useState("1");
  const [rates, setRates] = useState({});
  const [ratesBase, setRatesBase] = useState("");
  const [rateDate, setRateDate] = useState("");
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/currency", { params: { base } })
      .then((response) => {
        if (!active) return;
        setRates(response.data.rates);
        setRatesBase(base);
        setRateDate(response.data.date);
        setStale(response.data.stale);
        setTarget((current) =>
          current in response.data.rates
            ? current
            : base === "EUR"
              ? "USD"
              : "EUR"
        );
      })
      .catch((requestError) => {
        if (active) {
          setRatesBase(base);
          setError(
            requestError.response?.data?.message ||
              t("Could not load exchange rates.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [base, t]);

  const converted = useMemo(() => {
    const numericAmount = Number(amount);
    const rate = rates[target];

    if (!Number.isFinite(numericAmount) || !Number.isFinite(rate)) return null;
    return (numericAmount * rate).toFixed(2);
  }, [amount, rates, target]);

  const currencies = Object.keys(rates).sort();
  const isLoading = loading || ratesBase !== base;

  return (
    <section className="panel currency-panel" aria-labelledby="currency-heading">
      <h2 id="currency-heading">{t("Currency converter")}</h2>
      <p>{t("Exchange rates provided by Frankfurter.")}</p>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="currency-amount">{t("Amount")}</label>
          <input
            id="currency-amount"
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="currency-base">{t("From")}</label>
          <select
            id="currency-base"
            value={base}
            onChange={(event) => {
              setBase(event.target.value);
              setError("");
            }}
          >
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="currency-target">{t("To")}</label>
          <select
            id="currency-target"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          >
            {currencies.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && <p role="status">{t("Loading exchange rates...")}</p>}
      {error && <p role="alert">{error}</p>}
      {stale && rateDate && (
        <p role="status">
          {t("Showing saved rates from {{date}}; the exchange-rate service is unavailable.", { date: rateDate })}
        </p>
      )}
      {!isLoading && !error && converted !== null && (
        <p className="currency-result" aria-live="polite">
          {amount || "0"} {base} = {converted} {target}
          {rateDate && <span> (rate date: {rateDate})</span>}
        </p>
      )}
    </section>
  );
}
