import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/client";

function describeWeather(code, t) {
  if (code === 0) return t("Clear sky");
  if ([1, 2, 3].includes(code)) return t("Partly cloudy");
  if ([45, 48].includes(code)) return t("Fog");
  if ([51, 53, 55, 56, 57].includes(code)) return t("Drizzle");
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return t("Rain");
  if ([71, 73, 75, 77, 85, 86].includes(code)) return t("Snow");
  if ([95, 96, 99].includes(code)) return t("Thunderstorm");
  return t("Conditions unavailable");
}

function formatForecastDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(new Date(`${date}T12:00:00`));
}

export default function DestinationWeather({ destination }) {
  const { t } = useTranslation();
  const destinationId = destination._id;
  const coordinatesKey = destination.location?.coordinates?.join(",") || "";
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get(`/weather/${destinationId}`)
      .then((response) => {
        if (active) setWeather(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              t("Could not load the weather forecast.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    destinationId,
    coordinatesKey,
    t
  ]);

  return (
    <section
      className="weather-panel"
      aria-labelledby={`weather-heading-${destination._id}`}
    >
      <h3 id={`weather-heading-${destination._id}`}>
        {t("Weather in {{name}}", { name: destination.name })}
      </h3>

      {loading && <p role="status">{t("Loading weather forecast...")}</p>}
      {error && <p role="alert">{error}</p>}

      {weather && (
        <>
          <div className="weather-current">
            <p>
              <strong>{describeWeather(weather.current.weatherCode, t)}</strong>
            </p>
            <p>
              {weather.current.temperature}°C, {t("feels like")}{" "}
              {weather.current.apparentTemperature}°C
            </p>
            <p>{t("Humidity")}: {weather.current.humidity}%</p>
            <p>{t("Wind")}: {weather.current.windSpeed} km/h</p>
            <p>{t("Precipitation")}: {weather.current.precipitation} mm</p>
          </div>

          <h4>{t("7-day forecast")}</h4>
          <ul className="weather-forecast">
            {weather.forecast.map((day) => (
              <li key={day.date}>
                <strong>{formatForecastDate(day.date)}</strong>
                <span>{describeWeather(day.weatherCode, t)}</span>
                <span>
                  {t("High {{high}}°C · Low {{low}}°C", {
                    high: day.high,
                    low: day.low
                  })}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
