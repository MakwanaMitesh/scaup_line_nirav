// Short human-readable enquiry code, e.g. "AB-119". Callers check it is unused.
function generateEnquiryNumber() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const prefix = letters[Math.floor(Math.random() * letters.length)] + letters[Math.floor(Math.random() * letters.length)];
  const randomNum = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${randomNum}`;
}

module.exports = { generateEnquiryNumber };
