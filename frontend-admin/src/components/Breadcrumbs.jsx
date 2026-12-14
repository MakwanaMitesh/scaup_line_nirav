import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Breadcrumbs({ items = [] }) {
  if (!items || items.length === 0) return null;

  return (
    <nav className="flex items-center gap-2 text-xl font-bold text-[#101828]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        const label = typeof item === 'string' ? item : item.label;
        const path = typeof item === 'string' ? null : item.path;

        return (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-[#98A2B3] font-normal text-sm">/</span>}
            {isLast ? (
              <span className={idx === 0 ? "font-bold text-xl text-[#101828]" : "text-[#667085] font-medium text-sm"}>
                {label}
              </span>
            ) : path ? (
              <Link to={path} className="hover:text-[#FF5C00] transition-colors font-bold text-xl text-[#101828]">
                {label}
              </Link>
            ) : (
              <span className="font-bold text-xl text-[#101828]">{label}</span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
