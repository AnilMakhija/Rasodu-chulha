/* Rasodu Chulha — business settings. This is the ONE place to edit numbers and charges. */
window.RC_CONFIG = {
  whatsapp: '916355538898',   // country code 91 + 6355538898 (wa.me needs the country code to work)
  phoneDisplay: '6355538898',
  deliveryArea: 'Whitefield, Bengaluru',
  codCharge: 30,              // Cash-on-Delivery charge in ₹, added ONCE PER ORDER, never for online payment
  maxQty: 20,
  gaMeasurementId: '',        // optional Google Analytics ID (G-XXXXXXXXXX). Empty = no tracking.

  /* One-day trial price. NOT CONFIRMED YET, so leave as null.
   * While null the website says "Ask us on WhatsApp for the current one-day trial price."
   * When the business confirms the amount, set a number, e.g. trialPrice: 150 — it then appears in the Trial section. */
  trialPrice: null
};
