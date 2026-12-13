import { useState } from "react";
import { apiRequest } from "../api/client.js";
import { formatCurrency } from "../utils/format.js";

/**
 * Manages per-event ticket quantities, booking submission, and status feedback.
 */
export function useTicketBooking(token, onBookingSuccess) {
  const [ticketCounts, setTicketCounts] = useState({});
  const [bookingEventId, setBookingEventId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const setTicketCount = (eventId, nextCount) => {
    setTicketCounts((prev) => ({
      ...prev,
      [eventId]: nextCount,
    }));
  };

  const handleBook = async (eventId) => {
    const tickets = Number(ticketCounts[eventId] || 1);
    setBookingEventId(eventId);
    setStatusMessage("");
    setErrorMessage("");

    try {
      const res = await apiRequest(`/api/events/${eventId}/book`, {
        method: "POST",
        token,
        body: { tickets },
      });
      setStatusMessage(
        `Booking confirmed for ${res.booking.tickets} ticket(s)! Total: ${formatCurrency(
          res.booking.total_price
        )}`
      );
      onBookingSuccess();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBookingEventId(null);
    }
  };

  return {
    ticketCounts,
    setTicketCount,
    bookingEventId,
    statusMessage,
    errorMessage,
    handleBook,
  };
}
