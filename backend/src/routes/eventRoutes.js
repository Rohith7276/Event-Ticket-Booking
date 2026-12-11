import { Router } from "express";
import {
  addEvent,
  editEvent,
  getAllEvents,
  getEvent,
  removeEvent,
  searchAllEvents,
} from "../controllers/eventController.js";
import { authenticate, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getAllEvents);
router.get("/search", searchAllEvents);
router.get("/:id", getEvent);

router.post("/", authenticate, requireAdmin, addEvent);
router.put("/:id", authenticate, requireAdmin, editEvent);
router.delete("/:id", authenticate, requireAdmin, removeEvent);

export default router;
