/* Rasodu Chulha — business settings. This is the ONE place to edit numbers, charges and campaigns. */
window.RC_CONFIG = {
  whatsapp: '916355538898',   // country code 91 + 6355538898. wa.me needs the country code to work.
  phoneDisplay: '6355538898',
  codCharge: 30,              // Cash-on-Delivery charge in ₹, applied once per order, never to online payments
  maxQty: 20,
  gaMeasurementId: '',        // optional Google Analytics ID (G-XXXXXXXXXX). Empty = no tracking.

  /* ------------------------------------------------------------------
   * RASODU WINTER FEAST — December 2026 campaign
   * The terms below are PROPOSED. Nothing is shown or applied on the website
   * until the business sets approved: true.
   * The campaign also switches itself off after `end`.
   * Times are Indian Standard Time (+05:30) so expiry is the same for every visitor.
   * ------------------------------------------------------------------ */
  campaign: {
    approved: false,          // <-- set to true ONLY after the business approves these terms
    name: 'Rasodu Winter Feast',
    code: 'CHULHA15',
    percent: 15,
    maxDiscount: 75,          // ₹
    minSubtotal: 399,         // ₹ (eligible items only)
    firstOrderLimit: 50,      // shown as text; NOT enforced by the website (no backend)
    start: '2026-12-01T00:00:00+05:30',
    end: '2026-12-15T23:59:59+05:30',
    endLabel: '15 December 2026',
    tagline: 'A little taste of Rajasthan, a lot of love from our Chulha.'
  }
};
