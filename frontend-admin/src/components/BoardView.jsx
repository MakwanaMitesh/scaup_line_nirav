import React from 'react';
import {
  ShoppingCart,
  CheckCircle2,
  Truck,
  Clock,
  MoreVertical,
  Plus,
  SlidersHorizontal,
  Download,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { enquiryStatusInfo } from '../utils/enquiryStatus';

export default function BoardView({
  orders = [],
  onSelectOrder,
  onAddOrder
}) {
  // Four columns by status (see utils/enquiryStatus.js):
  // open work, out for delivery, delivered, and closed (not interested / cancelled).
  const inColumn = (col) => orders.filter((o) => enquiryStatusInfo(o.status).board === col);
  const activeOrders = inColumn('open');
  const succesOrders = inColumn('delivery');    // column 2: Dispatched
  const deliveryOrders = inColumn('delivered'); // column 3: Delivered
  const pendingOrders = inColumn('closed');

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm">
      
      {/* Board Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#EAECF0]">
        <div className="flex items-center gap-3">
          <span className="font-bold text-base text-[#101828]">Order</span>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F9FAFB] border border-[#EAECF0] rounded-xl text-xs font-semibold text-[#344054]">
            <Layers className="w-3.5 h-3.5 text-[#667085]" />
            <span>Board View</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EAECF0] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 transition-colors shadow-sm">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#667085]" />
            <span>Filter</span>
          </button>
          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#EAECF0] rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 transition-colors shadow-sm">
            <Download className="w-3.5 h-3.5 text-[#667085]" />
            <span>Export</span>
          </button>
          <button
            onClick={onAddOrder}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2F65F6] hover:bg-[#2555d4] text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Orders</span>
          </button>
        </div>
      </div>

      {/* 4-COLUMN KANBAN BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
        
        {/* COLUMN 1: Active Order (Orange Theme) */}
        <div className="bg-[#FCFCFD] rounded-2xl border border-[#EAECF0] p-4 flex flex-col min-h-[500px]">
          {/* Column Header */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#FF5C00]">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#FF5C00]" />
              <span className="font-bold text-xs text-[#101828]">Open</span>
              <span className="bg-[#FFF4EE] text-[#FF5C00] font-bold text-[11px] px-2 py-0.5 rounded-full">
                {activeOrders.length}
              </span>
            </div>
            <button className="p-1 text-[#98A2B3] hover:text-[#344054]">
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Cards List */}
          <div className="space-y-3 flex-1">
            {activeOrders.map(order => (
              <BoardCard
                key={order.id}
                order={order}
                onClick={() => onSelectOrder(order)}
              />
            ))}
            {activeOrders.length === 0 && (
              <div className="text-center py-10 text-xs text-[#98A2B3]">No active orders</div>
            )}
          </div>
        </div>

        {/* COLUMN 2: Succes (Blue Theme) */}
        <div className="bg-[#FCFCFD] rounded-2xl border border-[#EAECF0] p-4 flex flex-col min-h-[500px]">
          {/* Column Header */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#2F65F6]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2F65F6]" />
              <span className="font-bold text-xs text-[#101828]">Dispatched</span>
              <span className="bg-[#EFF8FF] text-[#2F65F6] font-bold text-[11px] px-2 py-0.5 rounded-full">
                {succesOrders.length}
              </span>
            </div>
            <button className="p-1 text-[#98A2B3] hover:text-[#344054]">
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {succesOrders.map(order => (
              <BoardCard
                key={order.id}
                order={order}
                onClick={() => onSelectOrder(order)}
              />
            ))}
            {succesOrders.length === 0 && (
              <div className="text-center py-10 text-xs text-[#98A2B3]">No completed orders</div>
            )}
          </div>
        </div>

        {/* COLUMN 3: Delivery (Green Theme) */}
        <div className="bg-[#FCFCFD] rounded-2xl border border-[#EAECF0] p-4 flex flex-col min-h-[500px]">
          {/* Column Header */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#10B981]">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#10B981]" />
              <span className="font-bold text-xs text-[#101828]">Delivered</span>
              <span className="bg-[#ECFDF5] text-[#10B981] font-bold text-[11px] px-2 py-0.5 rounded-full">
                {deliveryOrders.length}
              </span>
            </div>
            <button className="p-1 text-[#98A2B3] hover:text-[#344054]">
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {deliveryOrders.map(order => (
              <BoardCard
                key={order.id}
                order={order}
                onClick={() => onSelectOrder(order)}
              />
            ))}
            {deliveryOrders.length === 0 && (
              <div className="text-center py-10 text-xs text-[#98A2B3]">No orders in transit</div>
            )}
          </div>
        </div>

        {/* COLUMN 4: Pending (Red/Burgundy Theme) */}
        <div className="bg-[#FCFCFD] rounded-2xl border border-[#EAECF0] p-4 flex flex-col min-h-[500px]">
          {/* Column Header */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#F04438]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F04438]" />
              <span className="font-bold text-xs text-[#101828]">Closed</span>
              <span className="bg-[#FEF3F2] text-[#F04438] font-bold text-[11px] px-2 py-0.5 rounded-full">
                {pendingOrders.length}
              </span>
            </div>
            <button className="p-1 text-[#98A2B3] hover:text-[#344054]">
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {pendingOrders.map(order => (
              <BoardCard
                key={order.id}
                order={order}
                onClick={() => onSelectOrder(order)}
              />
            ))}
            {pendingOrders.length === 0 && (
              <div className="text-center py-10 text-xs text-[#98A2B3]">No pending review orders</div>
            )}
          </div>

          {/* Bottom Add button */}
          <button
            onClick={onAddOrder}
            className="w-full mt-3 py-2 border border-dashed border-[#EAECF0] rounded-xl text-xs font-semibold text-[#667085] hover:border-[#101828] hover:text-[#101828] transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>

      </div>

    </div>
  );
}

// INDIVIDUAL BOARD CARD MATCHING SCREENSHOT EXACT CARD DESIGN
function BoardCard({ order, onClick }) {
  const customerName = order.customer?.name || "Client Order";
  const companyOrBrand = order.customer?.companyName || order.notes || "Custom Print Order";
  const firstItem = order.items && order.items[0];
  const categoryName = order.source === 'CONTACT_FORM' ? "Contact form" : (firstItem?.category?.name || "Print Service");
  const imageCover = firstItem?.category?.coverImage || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=200&q=80";
  const qty = firstItem?.quantity || 1;
  const price = order.totalEstimatedCost ? Math.round(order.totalEstimatedCost / 1000) : 24;
  
  // Format creation date
  const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-[#EAECF0] p-4 shadow-sm hover:shadow-md hover:border-[#FF5C00]/40 transition-all cursor-pointer group"
    >
      {/* Top ID & Options */}
      <div className="flex items-center justify-between mb-3">
        <span className="font-bold text-xs text-[#344054]">
          {order.enquiryNumber}
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); }}
          className="text-[#98A2B3] hover:text-[#344054]"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Thumbnail + Title Row */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 border border-[#EAECF0]">
          <img src={imageCover} alt={categoryName} className="w-full h-full object-cover" />
        </div>
        <div className="overflow-hidden">
          <h4 className="font-semibold text-xs text-[#101828] truncate group-hover:text-[#FF5C00] transition-colors">
            {companyOrBrand}
          </h4>
          <span className="text-[11px] text-[#667085] block truncate">
            {categoryName} • x{qty}
          </span>
        </div>
      </div>

      {/* Bottom Price & Date Row (Matching Screenshot: "$19 March 15, 2026") */}
      <div className="flex items-center justify-between pt-2 border-t border-[#F2F4F7] text-xs">
        <span className="font-bold text-[#101828]">
          ${price}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-[#667085]">
          <Calendar className="w-3 h-3 text-[#98A2B3]" />
          <span>{dateStr}</span>
        </div>
      </div>
    </div>
  );
}
