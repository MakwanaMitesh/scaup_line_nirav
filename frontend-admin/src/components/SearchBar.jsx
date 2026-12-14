import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = "Search...", onClear }) {
  return (
    <div className="relative w-full max-w-xs">
      <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#FAFBFC] border border-[#D0D5DD] rounded-xl pl-10 pr-8 py-2 text-xs text-[#101828] placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#FF5C00] focus:border-transparent transition-all shadow-sm"
      />
      {value && onClear && (
        <button
          onClick={onClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#344054]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
