// Customer code: the customer's running number with a prefix, e.g. SCL-0001.
const PREFIX = 'SCL';

const formatCustomerCode = (n) => (n ? `${PREFIX}-${String(n).padStart(4, '0')}` : null);

// "SCL-0012", "scl12", "SCL 12" → 12; anything else → null.
function parseCustomerCode(q) {
  const m = String(q || '').trim().match(new RegExp(`^${PREFIX}[\\s-]*0*(\\d{1,9})$`, 'i'));
  return m ? parseInt(m[1], 10) : null;
}

module.exports = { PREFIX, formatCustomerCode, parseCustomerCode };
