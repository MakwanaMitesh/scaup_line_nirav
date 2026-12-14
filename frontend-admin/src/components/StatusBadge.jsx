import React from 'react';

export default function StatusBadge({ status, text, count }) {
  // Mapping statuses and styles based on the 4 column themes from the screenshot:
  // Active/Orange, Success/Blue, Delivery/Green, Pending/Red
  const getStyle = () => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
      case 'ACTIVE_ORDER':
      case 'ORANGE':
      case 'PRINT_QUEUE':
      case 'IN_PROGRESS':
      case 'PRINTING_IN_PROGRESS':
      case 'PRINTING_STARTED':
      case 'REQUIREMENT_DISCUSSION':
      case 'REVISION_REQUESTED':
      case 'IN_PACKAGING':
      case 'PACKAGING':
      case 'READY_FOR_PACKING':
      case 'SHIPMENT_BOOKED':
      case 'SHIPPED':
      case 'IN_TRANSIT':
      case 'PICKED_UP':
        return 'bg-[#FFF4EE] text-[#FF5C00] border-[#FF5C00]/20';
      case 'SUCCESS':
      case 'SUCCES':
      case 'BLUE':
      case 'DELIVERED':
      case 'COMPLETED':
      case 'APPROVED':
      case 'ACCEPTED':
      case 'CONVERTED_TO_ORDER':
      case 'PRINTING_COMPLETED':
      case 'PASSED':
      case 'PACKAGED':
        return 'bg-[#EFF8FF] text-[#2F65F6] border-[#2F65F6]/20';
      case 'DELIVERY':
      case 'GREEN':
      case 'DISPATCHED':
      case 'READY_TO_DISPATCH':
      case 'READY_FOR_DISPATCH':
      case 'QC_PASSED':
      case 'SENT':
      case 'SENT_FOR_APPROVAL':
        return 'bg-[#ECFDF5] text-[#10B981] border-[#10B981]/20';
      case 'OUT_FOR_DELIVERY':
        return 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC] font-black animate-pulse';
      case 'PENDING':
      case 'RED':
      case 'NEW':
      case 'UNDER_REVIEW':
      case 'CHANGES_REQUESTED':
      case 'REJECTED':
      case 'CANCELLED':
      case 'FAILED':
      case 'REJECTED_REPRINT':
      case 'DELIVERY_FAILED':
      case 'RETURNED':
      case 'RTO':
        return 'bg-[#FEF3F2] text-[#F04438] border-[#F04438]/20';
      case 'DRAFT':
      case 'NOT_INTERESTED':
      case 'EXPIRED':
      case 'NOT_STARTED':
      case 'WAITING_FOR_PRINTING':
      case 'PRINTING_ON_HOLD':
        return 'bg-[#F4F3F0] text-[#667085] border-[#D0D5DD]';
      default:
        return 'bg-[#F9FAFB] text-[#344054] border-[#EAECF0]';
    }
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStyle()}`}>
      <span>{text || status}</span>
      {count !== undefined && (
        <span className="font-extrabold ml-0.5 opacity-90">{count}</span>
      )}
    </span>
  );
}
