// Guests and wineries talk through the platform until a booking is paid.
// Messages are stored with email addresses, phone numbers and links removed.

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const URL_LIKE = /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|hr|net|org|eu|de|info|io|co)\b\S*/gi;
const PHONE = /(?:\+|00)?\d[\d\s().\/-]{6,}\d/g;
const SOCIAL = /\b(?:whatsapp|viber|telegram|instagram|facebook|signal)\b/gi;

export function filterContact(text: string): { text: string; filtered: boolean } {
  let out = text.trim().slice(0, 2000);
  const before = out;
  out = out.replace(EMAIL, "[…]").replace(URL_LIKE, "[…]").replace(PHONE, "[…]").replace(SOCIAL, "[…]");
  return { text: out, filtered: out !== before };
}
