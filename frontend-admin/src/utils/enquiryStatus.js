// Enquiry statuses the admin can choose, in the order of the usual flow:
// enquiry → WhatsApp chat → quotation → order → printing → delivery.
// `board` is the board-view column: open, delivery, delivered, closed.
export const ENQUIRY_STATUS_OPTIONS = [
  { value: 'NEW', label: 'New', board: 'open', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'CONTACTED', label: 'Contacted', board: 'open', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'REQUIREMENT_DISCUSSION', label: 'Requirement Discussion', board: 'open', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'QUOTATION_PENDING', label: 'Quotation Pending', board: 'open', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'QUOTATION_SENT', label: 'Quotation Sent', board: 'open', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'CONVERTED_TO_ORDER', label: 'Order Confirmed', board: 'open', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'PRINT_QUEUE', label: 'In Printing', board: 'open', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'DISPATCHED', label: 'Dispatched', board: 'delivery', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'DELIVERED', label: 'Delivered', board: 'delivered', color: 'bg-green-100 text-green-800 border-green-300' },
  { value: 'NOT_INTERESTED', label: 'Not Interested', board: 'closed', color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { value: 'CANCELLED', label: 'Cancelled', board: 'closed', color: 'bg-red-50 text-red-700 border-red-200' }
];

// Older statuses from the removed production module. Enquiries may still have
// them; they are shown with a readable name but are not offered as choices.
const LEGACY = {
  UNDER_REVIEW: ['Under Review', 'open'],
  QUOTED: ['Quoted', 'open'],
  DESIGN_PENDING: ['Design Pending', 'open'],
  DESIGN_IN_PROGRESS: ['Design In Progress', 'open'],
  DESIGN_APPROVAL: ['Design Approval', 'open'],
  DESIGN_APPROVED: ['Design Approved', 'open'],
  PRINTING_COMPLETED: ['Printing Completed', 'open'],
  QC_IN_PROGRESS: ['QC In Progress', 'open'],
  QC_PASSED: ['QC Passed', 'open'],
  PACKAGING: ['Packaging', 'open'],
  READY_TO_DISPATCH: ['Ready to Dispatch', 'delivery']
};

export function enquiryStatusInfo(value) {
  const found = ENQUIRY_STATUS_OPTIONS.find((s) => s.value === value);
  if (found) return found;
  const [label, board] = LEGACY[value] || [String(value || '').replace(/_/g, ' '), 'open'];
  return { value, label, board, color: 'bg-gray-100 text-gray-700 border-gray-200', legacy: true };
}
