/**
 * Customers must book at least MIN_BOOKING_LEAD_HOURS ahead so there is time
 * to arrange a driver. Pickup dates and times are UK wall-clock values
 * ("2026-12-22" + "20:30"), so "now" is read in the same time zone and the two
 * are compared as "YYYY-MM-DDTHH:MM" strings, which sort chronologically.
 */
export const MIN_BOOKING_LEAD_HOURS = 6;
export const BOOKING_TIME_ZONE = "Europe/London";

/**
 * The customer picks the time on the first page and pays a few pages later,
 * so the server allows this much slack on top of what the form enforced.
 */
export const CHECKOUT_GRACE_MINUTES = 30;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

function formatInZone(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: BOOKING_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** The earliest pickup the server accepts, as "YYYY-MM-DDTHH:MM" UK time. */
export function earliestAcceptedPickup(now = new Date()) {
  const leadMinutes = MIN_BOOKING_LEAD_HOURS * 60 - CHECKOUT_GRACE_MINUTES;
  return formatInZone(new Date(now.getTime() + leadMinutes * 60 * 1000));
}

/** Returns an error message, or "" when the pickup is far enough ahead. */
export function pickupLeadTimeError(pickupDate, pickupTime, now = new Date()) {
  const date = String(pickupDate || "");
  const time = String(pickupTime || "");

  if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(time)) {
    return "Please choose a pickup date and time";
  }

  if (`${date}T${time}` < earliestAcceptedPickup(now)) {
    return `Bookings must be made at least ${MIN_BOOKING_LEAD_HOURS} hours before pickup. Please choose a later pickup time.`;
  }

  return "";
}
