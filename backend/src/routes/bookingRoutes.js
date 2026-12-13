import { Router } from "express";
import {
  addSeats,
  book,
  cancelBooking,
  myBookings,
} from "../controllers/bookingController.js";
import { authenticate, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/events/:id/book", authenticate, book);
router.post("/events/:id/add-seats", authenticate, requireAdmin, addSeats);
router.post("/book", authenticate, book);
router.post("/add-seats", authenticate, requireAdmin, addSeats);
router.get("/bookings/me", authenticate, myBookings);
router.post("/bookings/:id/cancel", authenticate, cancelBooking);

export default router;
