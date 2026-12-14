// Customer code shown in the admin, e.g. SCL-0001 (same format as the backend's
// utils/customerCode.js). Takes a customer object or its number.
export function customerCode(customerOrNumber) {
  const n = typeof customerOrNumber === 'object' ? customerOrNumber?.customerNumber : customerOrNumber;
  return n ? `SCL-${String(n).padStart(4, '0')}` : '';
}

export function CustomerCodeBadge({ customer, className = '' }) {
  const code = customerCode(customer);
  if (!code) return null;
  return (
    <span className={`inline-flex items-center font-mono text-[11px] font-bold text-[#E87532] bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded-md whitespace-nowrap ${className}`}>
      {code}
    </span>
  );
}
