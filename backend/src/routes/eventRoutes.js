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

router.use(authenticate);

router.get("/", getAllEvents);
router.get("/search", searchAllEvents);
router.get("/:id", getEvent);

router.post("/", requireAdmin, addEvent);
router.put("/:id", requireAdmin, editEvent);
router.delete("/:id", requireAdmin, removeEvent);

export default router;
