import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { io } from "socket.io-client";
import api from "../api/client";

export default function HotelReviews({ hotelId, isLoggedIn }) {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const socket = io();
    const handleNewReview = ({ review, averageRating: newAverageRating }) => {
      if (!active) return;

      setReviews((current) =>
        current.some((item) => item._id === review._id)
          ? current
          : [review, ...current]
      );
      setAverageRating(newAverageRating);
    };

    socket.emit("hotel:join", hotelId);
    socket.on("review:new", handleNewReview);

    api
      .get(`/hotels/${hotelId}/reviews`)
      .then((response) => {
        if (!active) return;
        setReviews(response.data.reviews);
        setAverageRating(response.data.averageRating);
      })
      .catch(() => {
        if (active) setError(t("Could not load reviews."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      socket.emit("hotel:leave", hotelId);
      socket.off("review:new", handleNewReview);
      socket.disconnect();
    };
  }, [hotelId, t]);

  async function submitReview(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await api.post(`/hotels/${hotelId}/reviews`, {
        rating: Number(rating),
        comment
      });

      setMessage(t("Review submitted."));
      setComment("");
      setAverageRating(response.data.averageRating);
      setReviews((current) =>
        current.some((item) => item._id === response.data.review._id)
          ? current
          : [response.data.review, ...current]
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || t("Could not submit your review.")
      );
    }
  }

  return (
    <section aria-label="Hotel reviews">
      <h4>{t("Reviews")}</h4>
      <p>
        {t("Average rating {{rating}} out of 5", {
          rating: Number(averageRating).toFixed(1)
        })}
      </p>

      {loading && <p>{t("Loading reviews...")}</p>}

      {!loading && reviews.length === 0 && <p>{t("No reviews yet.")}</p>}

      {reviews.map((review) => (
        <article key={review._id}>
          <p>Rating {review.rating} out of 5</p>
          <p>{review.comment}</p>
        </article>
      ))}

      {isLoggedIn ? (
        <form onSubmit={submitReview}>
          <label htmlFor={`rating-${hotelId}`}>{t("Your rating")}</label>
          <select
            id={`rating-${hotelId}`}
            value={rating}
            onChange={(event) => setRating(event.target.value)}
          >
            <option value="5">{t("5, excellent")}</option>
            <option value="4">{t("4, good")}</option>
            <option value="3">{t("3, okay")}</option>
            <option value="2">{t("2, poor")}</option>
            <option value="1">{t("1, bad")}</option>
          </select>

          <label htmlFor={`comment-${hotelId}`}>{t("Your review")}</label>
          <textarea
            id={`comment-${hotelId}`}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength="1000"
            required
          />

          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}

          <button type="submit">{t("Submit review")}</button>
        </form>
      ) : (
        <p>{t("Log in to write a review.")}</p>
      )}
    </section>
  );
}
