import React from 'react';
import { MoreVertical, SlidersHorizontal, Calendar } from 'lucide-react';

export default function StatisticCard({
  title,
  icon: Icon,
  value,
  subtext,
  comparisonText,
  iconBg = "bg-[#FFF4EE]",
  iconColor = "text-[#FF5C00]",
  children
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className={`w-8 h-8 rounded-lg ${iconBg} ${iconColor} flex items-center justify-center`}>
              <Icon className="w-4 h-4" />
            </div>
          )}
          <h3 className="font-bold text-sm text-[#101828]">{title}</h3>
        </div>

        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#EAECF0] rounded-lg text-xs font-medium text-[#344054] hover:bg-gray-50">
            <SlidersHorizontal className="w-3 h-3 text-[#667085]" />
            <span>Filter</span>
          </button>
          <button className="p-1.5 text-[#98A2B3] hover:text-[#344054]">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Metric */}
      {value && (
        <div className="mb-4">
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-3xl text-[#101828]">{value}</span>
            {subtext && <span className="text-xs text-[#667085]">{subtext}</span>}
          </div>
          {comparisonText && (
            <p className="text-xs text-[#667085] mt-1">{comparisonText}</p>
          )}
        </div>
      )}

      {children}
    </div>
  );
}
