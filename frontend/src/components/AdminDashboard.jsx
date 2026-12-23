import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../api/client";
import LanguageSelector from "./LanguageSelector";

const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/admin/dashboard")
      .then((response) => {
        if (active) setDashboard(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Could not load dashboard statistics.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  const monthly = dashboard?.monthly || [];
  const maxBookings = Math.max(1, ...monthly.map((month) => month.bookings));
  const maxRevenue = Math.max(1, ...monthly.map((month) => month.revenue));

  return (
    <main className="app-shell admin-dashboard">
      <header className="page-heading">
        <div>
          <h1>{t("Admin dashboard")}</h1>
          <p>{t("Confirmed bookings and revenue by check-in month.")}</p>
        </div>
        <div className="page-actions">
          <LanguageSelector />
          <Link to="/">{t("Back to travel app")}</Link>
        </div>
      </header>

      {loading && <p role="status">{t("Loading dashboard...")}</p>}
      {error && <p role="alert">{error}</p>}

      {dashboard && (
        <>
          <section className="dashboard-stats" aria-label="Last 12 months totals">
            <article className="panel">
              <h2>{t("Confirmed bookings")}</h2>
              <p>{dashboard.totalBookings}</p>
            </article>
            <article className="panel">
              <h2>{t("Revenue")}</h2>
              <p>{currencyFormatter.format(dashboard.totalRevenue)}</p>
            </article>
          </section>

          <section className="panel" aria-labelledby="monthly-stats-heading">
            <h2 id="monthly-stats-heading">{t("Monthly performance")}</h2>
            <p>{t("Bars show monthly bookings and revenue; exact values are listed for screen readers and visual comparison.")}</p>
            <div className="dashboard-legend">
              <span><i className="booking-legend" /> {t("Bookings")}</span>
              <span><i className="revenue-legend" /> {t("Revenue")}</span>
            </div>

            <ol className="dashboard-chart">
              {monthly.map((month) => {
                const label = new Intl.DateTimeFormat(undefined, {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC"
                }).format(new Date(`${month.key}-01T00:00:00Z`));

                return (
                  <li key={month.key} className="dashboard-chart-row">
                    <strong>{label}</strong>
                    <span>{t("Bookings: {{count}}", { count: month.bookings })}</span>
                    <div
                      className="chart-track"
                      role="img"
                      aria-label={`${label}: ${month.bookings} bookings`}
                    >
                      <span
                        className="booking-bar"
                        style={{
                          width: `${(month.bookings / maxBookings) * 100}%`
                        }}
                      />
                    </div>
                    <span>{t("Revenue: {{amount}}", { amount: currencyFormatter.format(month.revenue) })}</span>
                    <div
                      className="chart-track"
                      role="img"
                      aria-label={`${label}: ${currencyFormatter.format(month.revenue)} revenue`}
                    >
                      <span
                        className="revenue-bar"
                        style={{
                          width: `${(month.revenue / maxRevenue) * 100}%`
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
