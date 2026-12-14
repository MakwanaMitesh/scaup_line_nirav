import React from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = "max-w-2xl" }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`bg-white rounded-3xl w-full ${maxWidth} max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-[#EAECF0]`}>
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between bg-white">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-[#101828]">{title}</h3>
            {subtitle && <p className="text-xs text-[#667085] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#98A2B3] hover:text-[#101828] rounded-xl hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {children}
        </div>

      </div>
    </div>
  );
}
