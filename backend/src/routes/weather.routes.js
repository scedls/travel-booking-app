import { Router } from "express";
import mongoose from "mongoose";
import Destination from "../models/Destination.js";

const router = Router();
const cache = new Map();
const CACHE_DURATION = 30 * 60 * 1000;

router.get("/:destinationId", async (req, res) => {
  const { destinationId } = req.params;

  if (!mongoose.isValidObjectId(destinationId)) {
    return res.status(400).json({ message: "Invalid destination ID." });
  }

  let destination;

  try {
    destination = await Destination.findById(destinationId);
  } catch (error) {
    console.error("Weather destination lookup error:", error);
    return res.status(500).json({ message: "Could not load destination." });
  }

  if (!destination) {
    return res.status(404).json({ message: "Destination not found." });
  }

  const coordinates = destination.location?.coordinates;

  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every(Number.isFinite)
  ) {
    console.error("Destination has invalid coordinates:", destinationId);
    return res.status(500).json({
      message: "Weather is unavailable for this destination."
    });
  }

  const [longitude, latitude] = coordinates;
  const cacheKey = `${longitude},${latitude}`;
  const cached = cache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return res.json({
      destination: {
        name: destination.name,
        country: destination.country
      },
      ...cached.weather
    });
  }

  cache.delete(cacheKey);

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "7"
  });

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!response.ok) {
      console.error("Weather provider returned status:", response.status);
      return res.status(502).json({
        message: "Weather service is temporarily unavailable."
      });
    }

    const result = await response.json();
    const current = result.current;
    const daily = result.daily;

    if (
      !current ||
      !daily ||
      !Array.isArray(daily.time) ||
      !Array.isArray(daily.weather_code) ||
      !Array.isArray(daily.temperature_2m_max) ||
      !Array.isArray(daily.temperature_2m_min) ||
      !daily.time.length ||
      daily.weather_code.length !== daily.time.length ||
      daily.temperature_2m_max.length !== daily.time.length ||
      daily.temperature_2m_min.length !== daily.time.length ||
      ![
        current.temperature_2m,
        current.apparent_temperature,
        current.relative_humidity_2m,
        current.precipitation,
        current.weather_code,
        current.wind_speed_10m
      ].every(Number.isFinite) ||
      !daily.weather_code.every(Number.isFinite) ||
      !daily.temperature_2m_max.every(Number.isFinite) ||
      !daily.temperature_2m_min.every(Number.isFinite)
    ) {
      console.error("Weather provider returned an invalid forecast.");
      return res.status(502).json({
        message: "Weather service returned invalid forecast data."
      });
    }

    const weather = {
      current: {
        time: current.time,
        temperature: current.temperature_2m,
        apparentTemperature: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        precipitation: current.precipitation,
        weatherCode: current.weather_code,
        windSpeed: current.wind_speed_10m
      },
      forecast: daily.time.map((date, index) => ({
        date,
        weatherCode: daily.weather_code[index],
        high: daily.temperature_2m_max[index],
        low: daily.temperature_2m_min[index]
      }))
    };

    for (const [key, entry] of cache) {
      if (entry.expiresAt <= Date.now()) {
        cache.delete(key);
      }
    }

    cache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_DURATION,
      weather
    });

    res.json({
      destination: {
        name: destination.name,
        country: destination.country
      },
      ...weather
    });
  } catch (error) {
    console.error("Weather request error:", error);
    res.status(502).json({
      message: "Weather service is temporarily unavailable."
    });
  }
});

export default router;
