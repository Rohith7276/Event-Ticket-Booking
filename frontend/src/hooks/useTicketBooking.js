import { useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "../api/client.js";
import { formatCurrency } from "../utils/format.js";
import { validatePositiveWholeNumber } from "../utils/validation.js";

/**
 * Manages per-event ticket quantities, booking submission, and toast feedback.
 */
export function useTicketBooking(token, onBookingSuccess) {
  const [ticketCounts, setTicketCounts] = useState({});
  const [bookingEventId, setBookingEventId] = useState(null);

  const setTicketCount = (eventId, nextCount) => {
    setTicketCounts((prev) => ({
      ...prev,
      [eventId]: nextCount,
    }));
  };

  const handleBook = async (eventId, maxAvailable) => {
    const rawCount = ticketCounts[eventId] ?? 1;
    const countError = validatePositiveWholeNumber(
      rawCount,
      "Tickets",
      maxAvailable
    );
    if (countError) {
      toast.error(countError);
      return;
    }

    const tickets = Number(rawCount);
    setBookingEventId(eventId);

    try {
      const res = await apiRequest(`/api/events/${eventId}/book`, {
        method: "POST",
        token,
        body: { tickets },
      });
      toast.success(
        `Booking confirmed for ${res.booking.tickets} ticket(s)! Total: ${formatCurrency(
          res.booking.total_price
        )}`
      );
      onBookingSuccess();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBookingEventId(null);
    }
  };

  return {
    ticketCounts,
    setTicketCount,
    bookingEventId,
    handleBook,
  };
}
