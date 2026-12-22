import { test } from "node:test";
import assert from "node:assert/strict";
import {
  earliestAcceptedPickup,
  pickupLeadTimeError,
} from "../src/modules/bookings/bookingLeadTime.js";

// 14:00 UTC on 22 Dec = 14:00 in London (GMT, no daylight saving).
const winterNow = new Date("2026-12-22T14:00:00Z");
// 14:00 UTC on 22 Jul = 15:00 in London (BST).
const summerNow = new Date("2026-07-22T14:00:00Z");

test("earliest accepted pickup is 6 hours ahead less the checkout grace, in UK time", () => {
  assert.equal(earliestAcceptedPickup(winterNow), "2026-12-22T19:30");
  assert.equal(earliestAcceptedPickup(summerNow), "2026-07-22T20:30");
});

test("rejects pickups less than 6 hours ahead", () => {
  assert.match(pickupLeadTimeError("2026-12-22", "14:30", winterNow), /at least 6 hours/);
  assert.match(pickupLeadTimeError("2026-12-22", "19:29", winterNow), /at least 6 hours/);
  assert.match(pickupLeadTimeError("2026-12-21", "23:00", winterNow), /at least 6 hours/);
});

test("accepts pickups 6 hours or more ahead", () => {
  assert.equal(pickupLeadTimeError("2026-12-22", "20:00", winterNow), "");
  assert.equal(pickupLeadTimeError("2026-12-22", "19:30", winterNow), "");
  assert.equal(pickupLeadTimeError("2026-12-23", "06:00", winterNow), "");
});

test("crosses midnight correctly", () => {
  const lateEvening = new Date("2026-12-22T22:00:00Z");
  assert.match(pickupLeadTimeError("2026-12-23", "03:00", lateEvening), /at least 6 hours/);
  assert.equal(pickupLeadTimeError("2026-12-23", "04:00", lateEvening), "");
});

test("requires a valid pickup date and time", () => {
  assert.match(pickupLeadTimeError("", "", winterNow), /choose a pickup date and time/);
  assert.match(pickupLeadTimeError("22/12/2026", "20:00", winterNow), /choose a pickup date and time/);
  assert.match(pickupLeadTimeError("2026-12-23", undefined, winterNow), /choose a pickup date and time/);
});
