import React from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { ENQUIRY_STATUS_OPTIONS, enquiryStatusInfo } from '../utils/enquiryStatus';

// Status shown as a coloured pill that is also a dropdown to change it.
export default function EnquiryStatusSelect({ value, onChange, saving = false, size = 'sm' }) {
  const info = enquiryStatusInfo(value);
  const pad = size === 'md' ? 'pl-3 pr-7 py-1 text-xs' : 'pl-2.5 pr-6 py-0.5 text-[10px]';
  return (
    <span className="relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <select
        value={value}
        disabled={saving}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Change enquiry status"
        className={`appearance-none rounded-full font-bold border cursor-pointer outline-none focus:ring-2 focus:ring-[#E87532]/40 disabled:opacity-60 ${pad} ${info.color}`}
      >
        {info.legacy && <option value={value} disabled>{info.label}</option>}
        {ENQUIRY_STATUS_OPTIONS.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      {saving
        ? <Loader2 className="w-3 h-3 absolute right-2 animate-spin pointer-events-none" />
        : <ChevronDown className="w-3 h-3 absolute right-2 pointer-events-none opacity-70" />}
    </span>
  );
}
