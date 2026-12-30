/** What a new password must contain. Shown while typing, and enforced by the API. */
export const passwordRules = [
  { pattern: /.{8,}/, text: "At least 8 characters" },
  { pattern: /[0-9]/, text: "At least 1 number" },
  { pattern: /[a-z]/, text: "At least 1 lowercase letter" },
  { pattern: /[A-Z]/, text: "At least 1 uppercase letter" },
];
