import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import { requireRole } from "../../middleware/requireRole.js";
import { createBooking } from "./booking.create.controller.js";
import {
  listBookings,
  assignDriver,
  updateStatus,
  driverLinkAuth,
  getDriverLinkBooking,
  completeViaDriverLink,
  resendCompletionCode,
} from "./booking.controller.js";
import { driverBooking } from "./driverBooking.js";
import { Booking } from "./booking.model.js";
import { Driver } from "../drivers/driver.model.js";
export const bookingRouter = Router();

// Public (customer website)
bookingRouter.post("/", createBooking);
bookingRouter.get("/driver-access", driverLinkAuth, getDriverLinkBooking);
bookingRouter.post("/driver-access/complete", driverLinkAuth, completeViaDriverLink);

// Admin
bookingRouter.get("/", auth, requireRole("ADMIN"), listBookings);
bookingRouter.patch("/:id/assign", auth, requireRole("ADMIN"), assignDriver);
bookingRouter.patch("/:id/status", auth, requireRole("ADMIN", "DRIVER"), updateStatus);
bookingRouter.post("/:id/resend-code", auth, requireRole("ADMIN"), resendCompletionCode);
bookingRouter.get(
  "/me",
  auth,
  requireRole("DRIVER"),
  async (req, res) => {
    // 1️⃣ Find driver profile linked to logged-in user
    const driver = await Driver.findOne({ userId: req.user.id });

    if (!driver) {
      return res.json([]); // driver profile not created yet
    }

    // 2️⃣ Fetch bookings assigned to this driver
    // Partner commission is internal and not shown to drivers.
    const bookings = await Booking.find({
      assignedDriverId: driver._id,
    })
      .select("-partner +completionCode")
      .populate("carId")
      .sort({ createdAt: -1 });

    // Drivers only learn whether a job-end code is needed, never the code.
    res.json(
      bookings.map((booking) => {
        return driverBooking(booking);
      })
    );
  }
);


bookingRouter.get(
  "/:id",
  auth,
  requireRole("ADMIN"),
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id)
        .select("+completionCode")
        .populate("carId")
        .populate({
          path: "assignedDriverId",
          populate: {
            path: "userId",
            select: "email",
          },
        });

      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      res.json(booking);
    } catch (err) {
      console.error("Fetch booking failed:", err);
      res.status(500).json({ message: "Failed to fetch booking" });
    }
  }
);

