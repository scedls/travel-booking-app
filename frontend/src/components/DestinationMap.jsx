import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

function RecenterMap({ position, zoom }) {
  const map = useMap();
  const latitude = position?.[0];
  const longitude = position?.[1];

  useEffect(() => {
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      map.setView([latitude, longitude], zoom);
    }
  }, [latitude, longitude, map, zoom]);

  return null;
}

function getPosition(place) {
  const coordinates = place?.location?.coordinates;

  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every(Number.isFinite)
  ) {
    return null;
  }

  const [longitude, latitude] = coordinates;
  return [latitude, longitude];
}

export default function DestinationMap({
  destinations = [],
  hotels = [],
  selectedDestination = null,
  userLocation = null
}) {
  const { t } = useTranslation();
  const destinationPoints = destinations
    .map((destination) => ({
      place: destination,
      position: getPosition(destination)
    }))
    .filter((item) => item.position);

  const hotelPoints = hotels
    .map((hotel) => ({
      place: hotel,
      position: getPosition(hotel)
    }))
    .filter((item) => item.position);

  const allPoints = [...destinationPoints, ...hotelPoints];
  const selectedPosition = getPosition(selectedDestination);
  const focusPosition = userLocation || selectedPosition;
  const mapZoom = focusPosition ? 12 : 2;

  if (allPoints.length === 0) {
    return (
      <p className="map-empty">
        {t("Map locations are unavailable. Check that seed data includes coordinates.")}
      </p>
    );
  }

  return (
    <section className="map-panel" aria-labelledby="map-heading">
      <div className="map-heading-row">
        <div>
          <h2 id="map-heading">{t("Map")}</h2>
          <p>
            {t("Purple markers are destinations. Green markers are hotels.")}
            {userLocation && ` ${t("Blue marks your location.")}`}
          </p>
        </div>
      </div>

      <MapContainer
        center={focusPosition || [30, 25]}
        zoom={mapZoom}
        scrollWheelZoom={false}
        className="travel-map"
      >
        <RecenterMap position={focusPosition} zoom={mapZoom} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {destinationPoints.map(({ place, position }) => (
          <CircleMarker
            key={`destination-${place._id}`}
            center={position}
            radius={9}
            pathOptions={{ color: "#8b5cf6", fillColor: "#8b5cf6", fillOpacity: 0.85 }}
          >
            <Popup>
              <strong>{place.name}</strong>
              <br />
              {t("Destination")} · {place.country}
            </Popup>
          </CircleMarker>
        ))}

        {hotelPoints.map(({ place, position }) => (
          <CircleMarker
            key={`hotel-${place._id}`}
            center={position}
            radius={7}
            pathOptions={{ color: "#16845b", fillColor: "#22a06b", fillOpacity: 0.85 }}
          >
            <Popup>
              <strong>{place.name}</strong>
              <br />
              {t("Hotel")} · ${place.pricePerNight} {t("per night")}
            </Popup>
          </CircleMarker>
        ))}

        {userLocation && (
          <CircleMarker
            center={userLocation}
            radius={6}
            pathOptions={{ color: "#2563eb", fillColor: "#3b82f6", fillOpacity: 1 }}
          >
            <Popup>{t("Your location")}</Popup>
          </CircleMarker>
        )}
      </MapContainer>

      <p className="map-note">
        {t("Demo coordinates are approximate. They show the city area, not verified hotel addresses.")}
      </p>
    </section>
  );
}
