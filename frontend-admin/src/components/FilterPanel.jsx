import React from 'react';
import { SlidersHorizontal, Download, Plus, ChevronDown } from 'lucide-react';

export default function FilterPanel({
  onFilter,
  onExport,
  onAction,
  actionLabel = "Add Item",
  showViewToggle = false,
  viewMode = 'board',
  onViewModeChange
}) {
  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      {showViewToggle && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F9FAFB] border border-[#EAECF0] rounded-xl text-xs font-semibold text-[#344054] cursor-pointer">
          <span>{viewMode === 'board' ? 'Board View' : 'Table View'}</span>
          <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
        </div>
      )}

      {onFilter && (
        <button
          type="button"
          onClick={onFilter}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 transition-colors shadow-sm bg-white"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#667085]" />
          <span>Filter</span>
        </button>
      )}

      {onExport && (
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 transition-colors shadow-sm bg-white"
        >
          <Download className="w-3.5 h-3.5 text-[#667085]" />
          <span>Export</span>
        </button>
      )}

      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2F65F6] hover:bg-[#2555d4] text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
