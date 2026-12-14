import React from 'react';

export function InputField({ label, error, required, ...props }) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-semibold text-[#344054]">
          {label} {required && <span className="text-[#FF5C00]">*</span>}
        </label>
      )}
      <input
        {...props}
        className={`w-full bg-[#FAFBFC] border ${error ? 'border-red-400 focus:ring-red-500' : 'border-[#D0D5DD] focus:ring-[#FF5C00]'} rounded-xl px-3.5 py-2 text-xs text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-sm`}
      />
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export function SelectField({ label, options = [], error, required, ...props }) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-semibold text-[#344054]">
          {label} {required && <span className="text-[#FF5C00]">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          {...props}
          className={`w-full bg-[#FAFBFC] border ${error ? 'border-red-400 focus:ring-red-500' : 'border-[#D0D5DD] focus:ring-[#FF5C00]'} rounded-xl px-3.5 py-2 text-xs text-[#101828] focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-sm appearance-none cursor-pointer`}
        >
          {options.map((opt, i) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const lbl = typeof opt === 'string' ? opt : opt.label;
            return <option key={i} value={val}>{lbl}</option>;
          })}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-[#667085]">
          <svg className="fill-current h-3.5 w-3.5" viewBox="0 0 20 20">
            <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
          </svg>
        </div>
      </div>
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export function TextareaField({ label, error, required, rows = 3, ...props }) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-semibold text-[#344054]">
          {label} {required && <span className="text-[#FF5C00]">*</span>}
        </label>
      )}
      <textarea
        rows={rows}
        {...props}
        className={`w-full bg-[#FAFBFC] border ${error ? 'border-red-400 focus:ring-red-500' : 'border-[#D0D5DD] focus:ring-[#FF5C00]'} rounded-xl px-3.5 py-2 text-xs text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-sm resize-y`}
      />
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}
