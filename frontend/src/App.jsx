import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "./api/client";
import AuthForm from "./components/AuthForm";
import AdminDestinations from "./components/AdminDestinations";
import AdminDashboard from "./components/AdminDashboard";
import HotelReviews from "./components/HotelReviews";
import ItineraryPlanner from "./components/ItineraryPlanner";
import DestinationMap from "./components/DestinationMap";
import DestinationWeather from "./components/DestinationWeather";
import CurrencyConverter from "./components/CurrencyConverter";
import DocumentVault from "./components/DocumentVault";
import ProtectedRoute from "./components/ProtectedRoute";
import LanguageSelector from "./components/LanguageSelector";

import "./App.css";


function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
function getNextDate(dateString) {
  if (!dateString) return getLocalDate();

  const [year, month, day] = dateString.split("-").map(Number);
  const next = new Date(year, month - 1, day + 1);

  const nextYear = next.getFullYear();
  const nextMonth = String(next.getMonth() + 1).padStart(2, "0");
  const nextDay = String(next.getDate()).padStart(2, "0");

  return `${nextYear}-${nextMonth}-${nextDay}`;
}


function HomePage() {
  const { t } = useTranslation();
  const nearbySearchId = useRef(0);
  const [destinations, setDestinations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [allHotels, setAllHotels] = useState([]);
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [nearbyMode, setNearbyMode] = useState(false);
  const [nearbyLocation, setNearbyLocation] = useState(null);
  const [nearbyMessage, setNearbyMessage] = useState("");
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [loadingDestinations, setLoadingDestinations] = useState(true);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [error, setError] = useState("");
  
  const [bookingHotel, setBookingHotel] = useState(null);
  const [bookingDates, setBookingDates] = useState({
    checkIn: "",
    checkOut: "",
    guests: "1"
  });
  const [bookingError, setBookingError] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  
  const [wishlist, setWishlist] = useState({
  hotels: [],
  destinations: []
});
const [wishlistError, setWishlistError] = useState("");

const [theme, setTheme] = useState(() => {
  const savedTheme = localStorage.getItem("theme");

  if (savedTheme) return savedTheme;

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
});

const [textSize, setTextSize] = useState(
  () => localStorage.getItem("textSize") || "normal"
);

  const [currentUser, setCurrentUser] = useState(() => {
  const savedUser = localStorage.getItem("user");
  return savedUser ? JSON.parse(savedUser) : null;
  
});

function handleAuth(data) {
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
  setCurrentUser(data.user);
}

function handleLogout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  setCurrentUser(null);
}

useEffect(() => {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("theme", theme);
}, [theme]);

useEffect(() => {
  document.documentElement.dataset.textSize = textSize;
  localStorage.setItem("textSize", textSize);
}, [textSize]);


  useEffect(() => {
    async function loadDestinations() {
      try {
        const response = await api.get("/destinations");
        setDestinations(response.data);
      } catch {
        setError(t("Could not load destinations. Check that the backend is running."));
      } finally {
        setLoadingDestinations(false);
      }
    }

    loadDestinations();
  }, [t]);

  useEffect(() => {
    let cancelled = false;

    async function loadMapHotels() {
      try {
        const response = await api.get("/hotels");
        if (!cancelled) {
          setAllHotels(response.data);
        }
      } catch {
        if (!cancelled) {
          setError(t("Could not load hotel markers."));
        }
      }
    }

    loadMapHotels();
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    const query = search.trim();

    if (!query) {
      return undefined;
    }

    let active = true;
    const timeoutId = setTimeout(async () => {
      setSuggestionsLoading(true);
      setSuggestionsError("");

      try {
        const response = await api.get("/destinations/suggest", {
          params: { q: query }
        });

        if (active) {
          setSuggestions(response.data);
        }
      } catch {
        if (active) {
          setSuggestionsError(t("Could not load destination suggestions."));
        }
      } finally {
        if (active) {
          setSuggestionsLoading(false);
        }
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [search, t]);

  function handleDestinationSearch(event) {
    setSearch(event.target.value);
    setSuggestions([]);
    setSuggestionsLoading(false);
    setSuggestionsError("");
  }

  useEffect(() => {
  let cancelled = false;

  async function loadWishlist() {
    try {
      const response = await api.get("/wishlist");

      if (!cancelled) {
        setWishlist(response.data);
      }
    } catch {
      if (!cancelled) {
        setWishlistError(t("Could not load saved trips."));
      }
    }
  }

  if (currentUser) {
    loadWishlist();
  }

  return () => {
    cancelled = true;
  };
}, [currentUser, t]);

  function isSaved(type, id) {
  const items = type === "hotels" ? wishlist.hotels : wishlist.destinations;
  return items.some((item) => item._id === id);
}

async function toggleWishlist(type, id) {
  setWishlistError("");

  try {
    if (isSaved(type, id)) {
      await api.delete(`/wishlist/${type}/${id}`);
    } else {
      await api.post(`/wishlist/${type}/${id}`, {});
    }

    const response = await api.get("/wishlist");
    setWishlist(response.data);
  } catch (requestError) {
    setWishlistError(
      requestError.response?.data?.message || t("Could not update saved trips.")
    );
  }
}


  async function showHotels(destination) {
    nearbySearchId.current += 1;
    setSelectedDestination(destination);
    setNearbyMode(false);
    setNearbyLocation(null);
    setNearbyMessage("");
    setHotels([]);
    setError("");
    setBookingHotel(null);
    setBookingMessage("");
    setLoadingHotels(true);

    try {
      const response = await api.get(
        `/destinations/${destination._id}/hotels`
      );
      setHotels(response.data);
    } catch {
      setError(t("Could not load hotels for this destination."));
    } finally {
      setLoadingHotels(false);
    }
  }

  function findNearbyHotels() {
    const requestId = nearbySearchId.current + 1;
    nearbySearchId.current = requestId;
    setSelectedDestination(null);
    setNearbyMode(true);
    setNearbyLocation(null);
    setNearbyMessage("");
    setHotels([]);
    setError("");
    setBookingHotel(null);
    setBookingMessage("");
    setLoadingHotels(true);

    if (!navigator.geolocation) {
      setLoadingHotels(false);
      setError(t("Your browser does not support location access."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (requestId !== nearbySearchId.current) return;

        const userLocation = [coords.latitude, coords.longitude];
        setNearbyLocation(userLocation);

        try {
          const response = await api.get("/hotels/nearby", {
            params: {
              longitude: coords.longitude,
              latitude: coords.latitude
            }
          });
          if (requestId === nearbySearchId.current) {
            setHotels(response.data);

            if (response.data.length === 0) {
              setNearbyMessage(t("No hotels found within 5 km of your location."));
            }
          }
        } catch (requestError) {
          if (requestId === nearbySearchId.current) {
            setError(
              requestError.response?.data?.message ||
                t("Could not search for nearby hotels.")
            );
          }
        } finally {
          if (requestId === nearbySearchId.current) {
            setLoadingHotels(false);
          }
        }
      },
      (locationError) => {
        if (requestId === nearbySearchId.current) {
          setLoadingHotels(false);
          setError(
            locationError.code === locationError.PERMISSION_DENIED
              ? t("Allow location access to find nearby hotels.")
              : t("Could not determine your location. Please try again.")
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }

  function openBookingForm(hotel) {
    setBookingHotel(hotel);
    setBookingDates({ checkIn: "", checkOut: "", guests: "1" });
    setBookingError("");
    setBookingMessage("");
  }

  async function submitBooking(event) {
    event.preventDefault();
    setBookingError("");
    setBookingMessage("");
    setBookingLoading(true);

    try {
      const response = await api.post("/bookings", {
        hotelId: bookingHotel._id,
        checkIn: bookingDates.checkIn,
        checkOut: bookingDates.checkOut,
        guests: Number(bookingDates.guests)
      });

      setBookingMessage(
        t("Booking confirmed. Total price: ${{price}}", {
          price: response.data.booking.totalPrice
        })
      );
      setBookingHotel(null);
    } catch (requestError) {
      setBookingError(
        requestError.response?.data?.message ||
          t("Booking failed. Check that the backend is running.")
      );
    } finally {
      setBookingLoading(false);
    }
  }

  const filteredDestinations = destinations.filter((destination) =>
    `${destination.name} ${destination.country}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function handleDestinationSaved(destination) {
    setDestinations((current) => {
      const exists = current.some((item) => item._id === destination._id);
      const updated = exists
        ? current.map((item) =>
            item._id === destination._id ? destination : item
          )
        : [...current, destination];

      return updated.sort((first, second) =>
        first.name.localeCompare(second.name)
      );
    });
    setSelectedDestination((current) =>
      current?._id === destination._id ? destination : current
    );
  }

  function handleDestinationDeleted(destinationId) {
    setDestinations((current) =>
      current.filter((destination) => destination._id !== destinationId)
    );

    if (selectedDestination?._id === destinationId) {
      setSelectedDestination(null);
      setHotels([]);
    }
  }

  return (
    <main className="app-shell">
      <header>
        <h1>{t("Travel Booking")}</h1>
        <p>{t("Choose a destination to explore its hotels.")}</p>
        <section aria-label={t("Display settings")}>
  <LanguageSelector />
  <button
    type="button"
    onClick={() =>
      setTheme((currentTheme) =>
        currentTheme === "dark" ? "light" : "dark"
      )
    }
  >
    {t("Switch to {{mode}} mode", {
      mode: t(theme === "dark" ? "light" : "dark")
    })}
  </button>

  <button
    type="button"
    onClick={() =>
      setTextSize((currentSize) =>
        currentSize === "large" ? "normal" : "large"
      )
    }
  >
    {textSize === "large" ? t("Use normal text") : t("Use larger text")}
  </button>
</section>

      </header>
<nav className="primary-nav" aria-label={t("Jump to section")}>
  <a href="#explore">{t("Explore")}</a>
  <a href="#saved-trips">{t("Saved trips")}</a>
  <a href="#itinerary">{t("Itinerary")}</a>
  <a href="#account">{t("Account")}</a>
  {currentUser?.role === "admin" && <Link to="/admin">{t("Admin dashboard")}</Link>}
</nav>

      {currentUser ? (
  <section>
    <p>{t("Logged in as {{email}}", { email: currentUser.email })}</p>
    <button type="button" onClick={handleLogout}>
      {t("Log out")}
    </button>
  </section>
) : (
  <AuthForm onAuth={handleAuth} />
)}
{currentUser && (
  <>
  <section aria-labelledby="saved-trips-heading">
    <h2 id="saved-trips-heading">{t("Saved trips")}</h2>

    {wishlistError && <p role="alert">{wishlistError}</p>}

    <h3>{t("Destinations")}</h3>
    {wishlist.destinations.length === 0 ? (
      <p>{t("No saved destinations yet.")}</p>
    ) : (
      <ul>
        {wishlist.destinations.map((destination) => (
          <li key={destination._id}>
            {destination.name}, {destination.country}
          </li>
        ))}
      </ul>
    )}

    <h3>{t("Hotels")}</h3>
    {wishlist.hotels.length === 0 ? (
      <p>{t("No saved hotels yet.")}</p>
    ) : (
      <ul>
        {wishlist.hotels.map((hotel) => (
          <li key={hotel._id}>{hotel.name}</li>
        ))}
      </ul>
    )}
  </section>
  <DocumentVault />
  </>
)}



      <section aria-labelledby="destinations-heading">
        <h2 id="destinations-heading">{t("Destinations")}</h2>

        <label htmlFor="destination-search">{t("Search destinations")}</label>
        <input
          id="destination-search"
          type="search"
          value={search}
          onChange={handleDestinationSearch}
          placeholder={t("Try Cairo or France")}
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls="destination-suggestions"
          aria-expanded={suggestions.length > 0}
        />

        <button
          type="button"
          onClick={findNearbyHotels}
          disabled={loadingHotels}
        >
          {nearbyMode && loadingHotels
            ? t("Finding nearby hotels...")
            : t("Find hotels near me")}
        </button>

        {suggestionsLoading && <p role="status">{t("Searching destinations...")}</p>}
        {suggestionsError && <p role="alert">{suggestionsError}</p>}
        {suggestions.length > 0 && (
          <ul
            id="destination-suggestions"
            className="destination-suggestions"
            aria-label="Destination suggestions"
          >
            {suggestions.map((destination) => (
              <li key={destination._id}>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSuggestions([]);
                    setSuggestionsLoading(false);
                    setSuggestionsError("");
                    showHotels(destination);
                  }}
                >
                  {destination.name}, {destination.country}
                </button>
              </li>
            ))}
          </ul>
        )}

        {loadingDestinations && <p>{t("Loading destinations...")}</p>}

        {!loadingDestinations && filteredDestinations.length === 0 && (
          <p>{t("No matching destinations found.")}</p>
        )}

        <div>
          {filteredDestinations.map((destination) => (
  <div key={destination._id}>
    <button
      type="button"
      onClick={() => showHotels(destination)}
      aria-pressed={selectedDestination?._id === destination._id}
    >
      {destination.name}, {destination.country}
    </button>

    {currentUser && (
      <button
        type="button"
        onClick={() => toggleWishlist("destinations", destination._id)}
        aria-pressed={isSaved("destinations", destination._id)}
      >
        {isSaved("destinations", destination._id)
          ? t("Saved destination")
          : t("Save destination")}
      </button>
    )}
  </div>
          ))}
        </div>
      </section>

      {currentUser?.role === "admin" && (
        <AdminDestinations
          destinations={destinations}
          onSaved={handleDestinationSaved}
          onDeleted={handleDestinationDeleted}
        />
      )}

      <DestinationMap
        destinations={destinations}
        hotels={selectedDestination || nearbyMode ? hotels : allHotels}
        selectedDestination={selectedDestination}
        userLocation={nearbyLocation}
      />

      <CurrencyConverter />

      {error && <p role="alert">{error}</p>}
      {bookingMessage && <p role="status">{bookingMessage}</p>}

      {(selectedDestination || nearbyMode) && (
        <section aria-labelledby="hotels-heading">
          <h2 id="hotels-heading">
            {selectedDestination
              ? t("Hotels in {{name}}", { name: selectedDestination.name })
              : t("Hotels near you")}
          </h2>

          {selectedDestination && (
            <DestinationWeather
              key={`${selectedDestination._id}-${selectedDestination.location?.coordinates?.join(",") || ""}`}
              destination={selectedDestination}
            />
          )}

          {loadingHotels && <p>{t("Loading hotels...")}</p>}

          {nearbyMessage && <p role="status">{nearbyMessage}</p>}

          {!loadingHotels && !error && hotels.length === 0 && (
            !nearbyMessage && (
              <p>
                {nearbyMode
                  ? t("No nearby hotels to show.")
                  : t("No hotels found for this destination.")}
              </p>
            )
          )}

          {hotels.map((hotel) => (
            <article key={hotel._id}>
              <h3>{hotel.name}</h3>
              <p>{hotel.description}</p>
              <p>${hotel.pricePerNight} {t("per night")}</p>

              <button type="button" onClick={() => openBookingForm(hotel)}>
                {t("Book this hotel")}
              </button>
    {currentUser && (
      <button
        type="button"
        onClick={() => toggleWishlist("hotels", hotel._id)}
        aria-pressed={isSaved("hotels", hotel._id)}
      >
        {isSaved("hotels", hotel._id) ? t("Saved hotel") : t("Save hotel")}
      </button>
    )}
              {bookingHotel?._id === hotel._id && (
                <form onSubmit={submitBooking}>
                  <h4>{t("Book {{name}}", { name: hotel.name })}</h4>
                  <p>{hotel.description}</p>
                  <label htmlFor="check-in">{t("Check-in")}</label>
                  <input
                    id="check-in"
                    type="date"
                    required
                    min={getLocalDate()}
                    value={bookingDates.checkIn}
                    onChange={(event) =>
                      setBookingDates({
                        ...bookingDates,
                        checkIn: event.target.value,
                        checkOut: ""
                      })
                    }
                  />

                  <label htmlFor="check-out">{t("Check-out")}</label>
                  <input
                    id="check-out"
                    type="date"
                    required
                    min={getNextDate(bookingDates.checkIn)}
                    value={bookingDates.checkOut}
                    onChange={(event) =>
                      setBookingDates({
                        ...bookingDates,
                        checkOut: event.target.value
                      })
                    }
                  />

                  <label htmlFor="guests">{t("Guests")}</label>
                  <input
                    id="guests"
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={bookingDates.guests}
                    onChange={(event) =>
                      setBookingDates({
                        ...bookingDates,
                        guests: event.target.value
                      })
                    }
                  />

                  {bookingError && <p role="alert">{bookingError}</p>}

                  <button type="submit" disabled={bookingLoading}>
                    {bookingLoading ? t("Booking...") : t("Confirm booking")}
                  </button>
                </form>
              )}
              <HotelReviews
                hotelId={hotel._id}
                isLoggedIn={Boolean(currentUser)}
              />
            </article>
          ))}
        </section>
      )}
      <section id="itinerary" className="panel">
  <ItineraryPlanner isLoggedIn={Boolean(currentUser)} />
</section>

    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
