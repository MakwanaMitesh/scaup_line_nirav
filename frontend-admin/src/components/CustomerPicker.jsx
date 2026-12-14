import React, { useEffect, useId, useRef, useState } from 'react';
import axios from 'axios';
import { Loader2, Search, X } from 'lucide-react';
import { CustomerCodeBadge } from '../utils/customerCode';

// Search box to pick a customer by code (SCL-0001), name or mobile number.
// value: the selected customer object or null. onChange(customer | null).
export default function CustomerPicker({ value, onChange, placeholder = 'Search by code (SCL-0001), name or mobile…' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const listId = useId();

  // Search as the admin types (short pause so every key press is not a request).
  useEffect(() => {
    const q = query.trim();
    if (!q) { setResults([]); setLoading(false); return undefined; }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get('/api/admin/customers', { params: { search: q, limit: 8 } });
        setResults(res.data?.data || []);
        setActive(0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Close the list when clicking elsewhere.
  useEffect(() => {
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const pick = (c) => {
    onChange(c);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-lg border border-[#D0D5DD]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <CustomerCodeBadge customer={value} />
            <span className="text-sm font-bold text-[#1D2939] truncate">{value.name}</span>
          </div>
          <p className="text-[11px] text-[#667085] mt-0.5 truncate">
            {[value.phone && `+${String(value.phone).replace(/^\+/, '')}`, value.companyName, value.city].filter(Boolean).join(' • ')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-[#667085] hover:text-red-600 hover:bg-red-50"
          title="Remove customer"
        >
          <X className="w-3.5 h-3.5" /> Remove
        </button>
      </div>
    );
  }

  const onKeyDown = (e) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); pick(results[active]); }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label="Search customer"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="w-full text-sm bg-white pl-9 pr-9 py-2.5 rounded-lg border border-[#D0D5DD] focus:outline-none focus:ring-2 focus:ring-[#E87532]"
      />
      {loading && <Loader2 className="w-4 h-4 text-[#98A2B3] absolute right-3 top-1/2 -translate-y-1/2 animate-spin" />}

      {open && query.trim() && !loading && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full max-h-72 overflow-y-auto bg-white rounded-lg border border-[#EAECF0] shadow-lg py-1">
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-[#667085]">No customer found.</li>
          ) : results.map((c, i) => (
            <li
              key={c.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(c); }}
              onMouseEnter={() => setActive(i)}
              className={`px-3 py-2 cursor-pointer ${i === active ? 'bg-orange-50' : ''}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <CustomerCodeBadge customer={c} />
                <span className="text-sm font-semibold text-[#1D2939] truncate">{c.name}</span>
              </div>
              <p className="text-[11px] text-[#667085] mt-0.5 truncate">
                {[c.phone && `+${String(c.phone).replace(/^\+/, '')}`, c.companyName, c.city].filter(Boolean).join(' • ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
