import React from 'react';
import { features } from '../config/features';
import { ShoppingCart, SlidersHorizontal, MoreVertical, Users, MessageSquare, Clock, Printer, Truck } from 'lucide-react';

export default function MetricCards({ metrics }) {
  const activeOrders = metrics?.activeOrders ?? 0;
  const deliveredOrders = metrics?.deliveredOrders ?? 0;
  const readyForDispatch = metrics?.readyForDispatch ?? 0;
  const printingInProgress = metrics?.printingInProgress ?? 0;
  const designPending = metrics?.designPending ?? 0;
  const pendingPayments = metrics?.pendingPayments ?? 0;
  const totalOrders = metrics?.totalOrders ?? 0;
  const totalEnquiries = metrics?.totalEnquiries ?? 0;
  const totalCustomers = metrics?.totalCustomers ?? 0;
  const totalQuotations = metrics?.totalQuotations ?? 0;

  const onlineRev = metrics?.revenue?.online ?? 0;
  const cashRev = metrics?.revenue?.cash ?? 0;
  const totalRev = metrics?.revenue?.total ?? (onlineRev + cashRev);

  // Distribution calculations for the progress bar
  const sumProgress = activeOrders + deliveredOrders + readyForDispatch + designPending || 1;
  const activePct = Math.round((activeOrders / sumProgress) * 100);
  const deliveredPct = Math.round((deliveredOrders / sumProgress) * 100);
  const readyPct = Math.round((readyForDispatch / sumProgress) * 100);
  const designPct = Math.round((designPending / sumProgress) * 100);

  return (
    <div className="space-y-6">
      
      {/* ROW 1: MASTER SCREENSHOT CARDS (Order Overview + Revenue Arc Gauge) */}
      {/* Orders: switched off for now (config/features.js) */}
      {features.orders && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* 1. ORDER OVERVIEW CARD */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm">
          {/* Card Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFF4EE] text-[#FF5C00] flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-[#101828]">Order Overview</h3>
            </div>

          </div>

          {/* Big Number Headline */}
          <div className="mb-6">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-3xl text-[#101828]">
                {totalOrders}.000
              </span>
              <span className="text-xs text-[#667085]">Orders</span>
            </div>
            <p className="text-xs text-[#667085] mt-1">
              Live PostgreSQL metrics across <span className="font-bold text-[#101828]">{totalEnquiries} enquiries</span>
            </p>
          </div>

          {/* Category Legend Tags */}
          <div className="grid grid-cols-4 gap-2 text-xs font-medium mb-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5C00]" />
              <span className="text-[#344054]">Active Order</span>
              <span className="font-bold text-[#101828] ml-auto">{activeOrders}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2F65F6]" />
              <span className="text-[#344054]">Success</span>
              <span className="font-bold text-[#101828] ml-auto">{deliveredOrders}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              <span className="text-[#344054]">Delivery</span>
              <span className="font-bold text-[#101828] ml-auto">{readyForDispatch}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
              <span className="text-[#344054]">Pending</span>
              <span className="font-bold text-[#101828] ml-auto">{designPending}</span>
            </div>
          </div>

          {/* Multi-Segment Color Progress Bar */}
          <div className="w-full h-8 rounded-xl bg-gray-100 flex overflow-hidden gap-1 p-1">
            <div
              style={{ width: `${Math.max(activePct, 25)}%` }}
              className="bg-[#FF5C00] h-full rounded-lg transition-all"
              title={`Active: ${activeOrders}`}
            />
            <div
              style={{ width: `${Math.max(deliveredPct, 20)}%` }}
              className="bg-[#2F65F6] h-full rounded-lg transition-all"
              title={`Success: ${deliveredOrders}`}
            />
            <div
              style={{ width: `${Math.max(readyPct, 15)}%` }}
              className="bg-[#10B981] h-full rounded-lg transition-all"
              title={`Delivery: ${readyForDispatch}`}
            />
            <div
              style={{ width: `${Math.max(designPct, 15)}%` }}
              className="bg-[#15803D] h-full rounded-lg transition-all"
              title={`Pending: ${designPending}`}
            />
          </div>
        </div>

        {/* 2. REVENUE CARD WITH SEMI-CIRCLE GAUGE */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EFF8FF] text-[#2F65F6] flex items-center justify-center font-bold text-xs">
                $
              </div>
              <h3 className="font-bold text-sm text-[#101828]">Revenew</h3>
            </div>

            <div className="flex items-center gap-2">
              <button className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#EAECF0] rounded-lg text-xs font-medium text-[#344054] hover:bg-gray-50 bg-white">
                <SlidersHorizontal className="w-3 h-3 text-[#667085]" />
                <span>Filter</span>
              </button>
              <button className="p-1.5 text-[#98A2B3] hover:text-[#344054]">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-4 py-2">
            <div className="col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-[#FF5C00]" />
                <div>
                  <span className="text-[11px] text-[#667085] block">Online</span>
                  <span className="font-bold text-sm text-[#101828]">
                    ${onlineRev.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-[#2F65F6]" />
                <div>
                  <span className="text-[11px] text-[#667085] block">Cash</span>
                  <span className="font-bold text-sm text-[#101828]">
                    ${cashRev.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Semi-Circle Speedometer / Arc Gauge */}
            <div className="col-span-7 flex flex-col items-center justify-center relative">
              <svg viewBox="0 0 160 85" className="w-44 h-auto overflow-visible">
                <path
                  d="M 15 80 A 65 65 0 0 1 145 80"
                  fill="none"
                  stroke="#F2F4F7"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M 15 80 A 65 65 0 0 1 80 15"
                  fill="none"
                  stroke="#FF5C00"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M 85 15 A 65 65 0 0 1 135 45"
                  fill="none"
                  stroke="#2F65F6"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
              </svg>

              <div className="text-center -mt-3">
                <span className="block font-black text-2xl text-[#101828]">
                  ${totalRev.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="text-center pt-2 border-t border-[#EAECF0]/60">
            <p className="text-xs text-[#667085]">
              Quoted value: <span className="font-bold text-[#101828]">₹{(metrics?.revenue?.quotedTotal || totalRev).toLocaleString()}</span>
            </p>
          </div>
        </div>

      </div>
      )}

      {/* ROW 2: DETAILED OPERATIONAL METRICS REQUESTED IN BRIEF */}
      <div className={`grid gap-4 ${features.orders ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' : 'grid-cols-2'}`}>
        
        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Total Enquiries</span>
            <MessageSquare className="w-3.5 h-3.5 text-[#FF5C00]" />
          </div>
          <span className="font-bold text-xl text-[#101828] block">{totalEnquiries}</span>
          <span className="text-[10px] text-[#667085]">All customer leads</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Customers</span>
            <Users className="w-3.5 h-3.5 text-[#2F65F6]" />
          </div>
          <span className="font-bold text-xl text-[#101828] block">{totalCustomers}</span>
          <span className="text-[10px] text-[#667085]">Registered clients</span>
        </div>

        {/* Orders: switched off for now (config/features.js) */}
        {features.orders && (<>
        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Pending Payments</span>
            <Clock className="w-3.5 h-3.5 text-[#F04438]" />
          </div>
          <span className="font-bold text-xl text-[#F04438] block">₹{pendingPayments.toLocaleString()}</span>
          <span className="text-[10px] text-[#667085]">Awaiting balance</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Design Pending</span>
            <Clock className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <span className="font-bold text-xl text-[#101828] block">{designPending}</span>
          <span className="text-[10px] text-[#667085]">Proofing stage</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Press Printing</span>
            <Printer className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <span className="font-bold text-xl text-[#101828] block">{printingInProgress}</span>
          <span className="text-[10px] text-[#667085]">On machines</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#EAECF0] shadow-sm">
          <div className="flex items-center justify-between text-[#667085] mb-2">
            <span className="text-[11px] font-semibold uppercase">Dispatched / Delv</span>
            <Truck className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <span className="font-bold text-xl text-[#101828] block">{readyForDispatch + deliveredOrders}</span>
          <span className="text-[10px] text-[#667085]">In transit / Done</span>
        </div>
        </>)}

      </div>

    </div>
  );
}
