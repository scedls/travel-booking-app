import { Router } from "express";
import Rate from "../models/Rate.js";

const router = Router();
const CACHE_DURATION = 24 * 60 * 60 * 1000;

function toRateObject(rates) {
  return rates instanceof Map ? Object.fromEntries(rates) : rates;
}

router.get("/", async (req, res) => {
  const base = typeof req.query.base === "string"
    ? req.query.base.trim().toUpperCase()
    : "USD";

  if (!/^[A-Z]{3}$/.test(base)) {
    return res.status(400).json({ message: "Use a three-letter base currency." });
  }

  let cachedRate;

  try {
    cachedRate = await Rate.findOne({ base });
  } catch (error) {
    console.error("Currency cache lookup error:", error);
    return res.status(500).json({ message: "Could not load exchange rates." });
  }

  const cacheIsFresh =
    cachedRate && Date.now() - cachedRate.fetchedAt.getTime() < CACHE_DURATION;

  if (cacheIsFresh) {
    return res.json({
      base,
      date: cachedRate.rateDate,
      rates: toRateObject(cachedRate.rates),
      stale: false
    });
  }

  try {
    const response = await fetch(
      `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!response.ok) {
      throw new Error(`Frankfurter returned status ${response.status}.`);
    }

    const result = await response.json();

    if (
      result.base !== base ||
      typeof result.date !== "string" ||
      !result.rates ||
      typeof result.rates !== "object"
    ) {
      throw new Error("Frankfurter returned invalid exchange-rate data.");
    }

    const rates = { [base]: 1 };

    for (const [currency, value] of Object.entries(result.rates)) {
      if (!/^[A-Z]{3}$/.test(currency) || !Number.isFinite(value) || value <= 0) {
        throw new Error("Frankfurter returned an invalid exchange rate.");
      }
      rates[currency] = value;
    }

    const updatedRate = await Rate.findOneAndUpdate(
      { base },
      { $set: { rates, rateDate: result.date, fetchedAt: new Date() } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.json({
      base,
      date: updatedRate.rateDate,
      rates: toRateObject(updatedRate.rates),
      stale: false
    });
  } catch (error) {
    console.error("Currency rate refresh failed:", error.message);

    if (cachedRate) {
      return res.json({
        base,
        date: cachedRate.rateDate,
        rates: toRateObject(cachedRate.rates),
        stale: true
      });
    }

    return res.status(502).json({
      message: "Exchange rates are unavailable and no saved rates exist."
    });
  }
});

export default router;
