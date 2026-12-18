import test from "node:test";
import assert from "node:assert/strict";
import { bookingConfirmedEmail } from "../src/emails/bookingConfirmed.js";
import { customerBookingCompletedEmail } from "../src/emails/customerBookingCompleted.js";
import { driverAssignedEmail } from "../src/emails/driverAssigned.js";
import { bookingCompletedEmail } from "../src/emails/bookingCompleted.js";
import { adminBookingConfirmedEmail } from "../src/emails/adminBookingConfirmed.js";
import { adminBookingCompletedEmail } from "../src/emails/adminBookingCompleted.js";
import { jobEndCodeEmail } from "../src/emails/jobEndCode.js";

const booking = {
  _id: "507f1f77bcf86cd799439011",
  customerName: "Test <Customer>",
  customerEmail: "customer@example.com",
  customerPhone: "+44 7700 900123",
  pickupLocation: "Airport",
  dropoffLocation: "City",
  pickupDate: "2026-07-20",
  pickupTime: "14:30",
  isReturnTrip: true,
  returnTrip: {
    pickupLocation: "City Return",
    dropoffLocation: "Airport Return",
    pickupDate: "2026-07-27",
    pickupTime: "09:15",
  },
  carId: { name: "Executive Saloon" },
  passengers: 3,
  luggage: {
    largeBags23kg: 2,
    smallBags15kg: 1,
    shoulderBags: 2,
    extraLargeItemType: "wheelchair",
    extraLargeItemNote: "Folding <chair>",
  },
  flight: {
    flightNumber: "BA123",
    arrivingFrom: "London",
    arrivalDateTime: "2026-07-20T13:45:00.000Z",
    meetAndGreet: true,
  },
  paymentIntentId: "pi_test_123",
  status: "PENDING",
  createdAt: "2026-07-01T10:00:00.000Z",
  assignedDriverId: { name: "Driver One" },
  pricing: {
    baseFare: 35,
    returnBaseFare: 35,
    carDiscountAmount: 5,
    couponDiscountAmount: 10,
    meetAndGreetFee: 5,
    airportPickupFee: 0,
    appliedCoupon: "SAVE10",
    totalFare: 50,
  },
};

test("customer confirmation contains reference, journey, and GBP total", () => {
  const email = bookingConfirmedEmail({ booking });
  assert.match(email.subject, /99439011/);
  assert.match(email.html, /Airport/);
  assert.match(email.html, /&pound;50\.00/);
  assert.doesNotMatch(email.html, /Test <Customer>/);
});

test("admin confirmation contains escaped customer and paid total", () => {
  const email = adminBookingConfirmedEmail({ booking });
  assert.match(email.subject, /99439011/);
  assert.match(email.html, /Test &lt;Customer&gt;/);
  assert.match(email.html, /&pound;50\.00/);
});

test("customer and admin confirmations contain the complete booking snapshot", () => {
  for (const email of [
    bookingConfirmedEmail({ booking }),
    adminBookingConfirmedEmail({ booking }),
  ]) {
    assert.match(email.html, /\+44 7700 900123/);
    assert.match(email.html, /Executive Saloon/);
    assert.match(email.html, /City Return/);
    assert.match(email.html, /BA123/);
    assert.match(email.html, /5 items/);
    assert.match(email.html, /Large \(23kg\): 2/);
    assert.match(email.html, /Folding &lt;chair&gt;/);
    assert.match(email.html, /Return journey/);
    assert.doesNotMatch(email.html, /pi_test_123/);
  }
});

test("all booking detail emails show pickup and return times with AM and PM", () => {
  for (const template of [
    bookingConfirmedEmail,
    adminBookingConfirmedEmail,
    driverAssignedEmail,
    bookingCompletedEmail,
    customerBookingCompletedEmail,
    adminBookingCompletedEmail,
    jobEndCodeEmail,
  ]) {
    const email = template({ booking });
    assert.match(email.html, /2:30 PM/);
    assert.match(email.html, /9:15 AM/);
    assert.doesNotMatch(email.html, /14:30|09:15/);
  }
});

test("booking confirmation formats midnight and noon correctly", () => {
  const email = bookingConfirmedEmail({
    booking: {
      ...booking,
      pickupTime: "00:00",
      returnTrip: { ...booking.returnTrip, pickupTime: "12:00" },
    },
  });
  assert.match(email.html, /12:00 AM/);
  assert.match(email.html, /12:00 PM/);
});

test("driver assignment includes the completion link and hides the customer fare", () => {
  const email = driverAssignedEmail({ booking, completionLink: "https://zalt.uk/driver/complete#token=test" });
  assert.match(email.subject, /99439011/);
  assert.match(email.html, /Airport/);
  assert.doesNotMatch(email.html, /&pound;50\.00|Total paid|80%/);
  assert.match(email.html, /driver\/complete#token=test/);
  assert.match(email.html, /job-end code/);
});

test("driver completion hides automatic earnings and only shows an agreed amount", () => {
  const email = bookingCompletedEmail({ booking, driverShare: 40 });
  assert.doesNotMatch(email.html, /&pound;40\.00|&pound;50\.00|80%|Total paid/);
  for (const template of [bookingCompletedEmail, driverAssignedEmail]) {
    const agreed = template({ booking: { ...booking, driverAmount: 27.5 } });
    assert.match(agreed.html, /&pound;27\.50/);
    assert.doesNotMatch(agreed.html, /&pound;50\.00|80%|Total paid/);
  }
});

test("customer completion contains the journey and paid total", () => {
  const email = customerBookingCompletedEmail({ booking });
  assert.match(email.subject, /99439011/);
  assert.match(email.html, /Airport/);
  assert.match(email.html, /&pound;50\.00/);
  assert.match(email.html, /two more rides/);
  assert.match(email.html, /discount in pounds/);
  assert.doesNotMatch(email.html, /discount of|£\d/);
});

test("admin completion contains driver and platform shares", () => {
  const email = adminBookingCompletedEmail({
    booking,
    driverShare: 40,
    platformShare: 10,
  });
  assert.match(email.html, /&pound;40\.00/);
  assert.match(email.html, /&pound;10\.00/);
});

test("all booking emails use the shared branded layout", () => {
  const emails = [
    bookingConfirmedEmail({ booking }),
    customerBookingCompletedEmail({ booking }),
    driverAssignedEmail({ booking }),
    bookingCompletedEmail({ booking, driverShare: 40 }),
    adminBookingConfirmedEmail({ booking }),
    adminBookingCompletedEmail({
      booking,
      driverShare: 40,
      platformShare: 10,
    }),
  ];

  for (const email of emails) {
    assert.match(email.html, /^<!doctype html>/);
    assert.match(email.html, /Zalt/);
    assert.match(email.html, /support@zalt\.uk/);
    assert.match(email.html, /max-width:620px/);
  }
});

test("booking emails list intermediate stops in order and escape them", () => {
  const multiStopBooking = {
    ...booking,
    stops: [
      { location: "Hotel <One>", placeId: "stop-1" },
      { location: "  ", placeId: "blank" },
      { location: "Office Two", placeId: "stop-2" },
    ],
  };

  for (const email of [
    bookingConfirmedEmail({ booking: multiStopBooking }),
    adminBookingConfirmedEmail({ booking: multiStopBooking }),
    driverAssignedEmail({ booking: multiStopBooking }),
  ]) {
    assert.match(email.html, /Stop 1/);
    assert.match(email.html, /Hotel &lt;One&gt;/);
    assert.match(email.html, /Stop 2/);
    assert.match(email.html, /Office Two/);
    assert.doesNotMatch(email.html, /Stop 3/);
    assert.ok(
      email.html.indexOf("Hotel &lt;One&gt;") < email.html.indexOf("Office Two")
    );
  }
});

test("booking emails without stops show no stop rows", () => {
  const email = bookingConfirmedEmail({ booking });
  assert.doesNotMatch(email.html, /Stop 1/);
});
