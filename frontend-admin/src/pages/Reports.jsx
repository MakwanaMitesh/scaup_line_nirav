import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Package, 
  Truck, 
  Printer, 
  Calendar, 
  Filter, 
  RefreshCw, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Layers,
  ChevronRight,
  ArrowUpRight,
  IndianRupee,
  PieChart,
  FileText
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';

const DATE_PRESETS = [
  { id: 'ALL', label: 'All Time' },
  { id: 'TODAY', label: 'Today' },
  { id: '7_DAYS', label: 'Last 7 Days' },
  { id: 'THIS_MONTH', label: 'This Month' },
  { id: '30_DAYS', label: 'Last 30 Days' },
  { id: 'THIS_YEAR', label: 'Financial Year (FY)' }
];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [useCustomDates, setUseCustomDates] = useState(false);

  // Report state
  const [report, setReport] = useState({
    summary: {
      totalEnquiries: 0,
      convertedEnquiries: 0,
      conversionRate: 0,
      totalOrders: 0,
      completedOrders: 0,
      cancelledOrders: 0
    },
    financials: {
      totalQuotationValue: 0,
      totalConfirmedOrderValue: 0,
      receivedPayments: 0,
      outstandingPayments: 0
    },
    categoryWiseOrders: [],
    monthlyPerformance: [],
    printingStatusSummary: {
      waiting: 0,
      started: 0,
      inProgress: 0,
      completed: 0,
      onHold: 0,
      total: 0
    },
    courierDeliverySummary: {
      readyForDispatch: 0,
      shipmentBooked: 0,
      shipped: 0,
      inTransit: 0,
      outForDelivery: 0,
      delivered: 0,
      deliveryFailed: 0,
      returned: 0,
      total: 0
    }
  });

  // Fetch categories for filter dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axios.get('/api/categories');
        if (res.data?.success) {
          setCategories(res.data.data || []);
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch report data
  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = {
        datePreset: useCustomDates ? undefined : selectedPreset,
        startDate: useCustomDates ? customStart : undefined,
        endDate: useCustomDates ? customEnd : undefined,
        categoryId: selectedCategory
      };

      const res = await axios.get('/api/admin/reports/executive', { params });
      if (res.data?.success && res.data.data) {
        setReport(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load executive report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedPreset, selectedCategory, useCustomDates]);

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (customStart && customEnd) {
      setUseCustomDates(true);
      fetchReport();
    }
  };

  const handlePresetClick = (presetId) => {
    setSelectedPreset(presetId);
    setUseCustomDates(false);
    setCustomStart('');
    setCustomEnd('');
  };

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      
      {/* Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 mb-1">
            <span>Reports & Settings</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#FF5C00]">Executive Business Reports</span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Executive Business & Production Reports</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Real-time financial performance, conversion rates, category contributions, and operational production statistics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchReport}
            className="p-2 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors shadow-sm flex items-center gap-2 text-xs font-bold"
            title="Recalculate Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#FF5C00]' : ''}`} />
            <span>Recalculate</span>
          </button>
        </div>
      </div>

      {/* Filter Bar: Date Range Presets + Category Dropdown + Custom Range */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Preset Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map(preset => (
              <button
                key={preset.id}
                onClick={() => handlePresetClick(preset.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  !useCustomDates && selectedPreset === preset.id
                    ? 'bg-[#FF5C00] text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Category Filter Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider shrink-0">Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs px-3 py-1.5 border border-gray-200 rounded-xl bg-gray-50 font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF5C00]/20 max-w-[200px]"
            >
              <option value="ALL">All Service Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Custom Date Range Picker */}
        <form onSubmit={handleApplyCustomDates} className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-3 text-xs">
          <span className="text-gray-400 font-bold uppercase tracking-wider text-[11px] flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Custom Date Range:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1 border border-gray-200 rounded-lg text-xs"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1 border border-gray-200 rounded-lg text-xs"
            />
            <button
              type="submit"
              disabled={!customStart || !customEnd}
              className="px-3 py-1 bg-gray-800 text-white rounded-lg text-xs font-bold hover:bg-gray-900 disabled:opacity-40"
            >
              Apply Filter
            </button>
          </div>
          {useCustomDates && (
            <span className="text-orange-600 font-bold text-xs bg-orange-50 px-2 py-0.5 rounded">
              Active: {customStart} to {customEnd}
            </span>
          )}
        </form>
      </div>

      {/* 4 Financial Performance Metric Cards */}
      <div>
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
          <span>Financial Performance & Cash Flow</span>
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Total Quotation Pipeline */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Quoted Pipeline</p>
              <h3 className="text-2xl font-black text-gray-900 mt-1">₹ {report.financials.totalQuotationValue.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1 mt-0.5">
                <FileText className="w-3.5 h-3.5" /> All Estimates Issued
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-600">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          {/* Card 2: Confirmed Order Revenue */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Confirmed Order Value</p>
              <h3 className="text-2xl font-black text-blue-600 mt-1">₹ {report.financials.totalConfirmedOrderValue.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] font-semibold text-blue-600 flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Accepted & In Production
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          {/* Card 3: Received Payments */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Received Payments</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">₹ {report.financials.receivedPayments.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 mt-0.5">
                <TrendingUp className="w-3.5 h-3.5" /> Realized Bank & UPI Funds
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <IndianRupee className="w-6 h-6" />
            </div>
          </div>

          {/* Card 4: Outstanding Payments */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Outstanding Payments</p>
              <h3 className="text-2xl font-black text-orange-600 mt-1">₹ {report.financials.outstandingPayments.toLocaleString('en-IN')}</h3>
              <span className="text-[11px] font-semibold text-orange-600 flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5" /> Due Prior to Dispatch
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600">
              <Clock className="w-6 h-6" />
            </div>
          </div>

        </div>
      </div>

      {/* 4 Pipeline Volume Metric Cards */}
      <div>
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          <span>Enquiry & Order Conversions</span>
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Total Enquiries</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-gray-900">{report.summary.totalEnquiries}</span>
              <span className="text-xs text-gray-400">leads received</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Converted Orders</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-blue-600">{report.summary.convertedEnquiries}</span>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                {report.summary.conversionRate}% conversion
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Completed Deliveries</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-emerald-600">{report.summary.completedOrders}</span>
              <span className="text-xs text-emerald-600 font-semibold">100% fulfilled</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Cancelled / Cold</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-red-500">{report.summary.cancelledOrders}</span>
              <span className="text-xs text-red-500 font-semibold">closed leads</span>
            </div>
          </div>

        </div>
      </div>

      {/* Middle Section: Category Breakdown + Monthly Performance Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Category-Wise Orders & Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF5C00] flex items-center justify-center">
                <PieChart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Category-Wise Performance</h3>
                <p className="text-[11px] text-gray-400">Order counts, units & revenue contribution by service</p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-gray-50/80 text-gray-400 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100">
                <tr>
                  <th className="py-2.5 px-3">Category Name</th>
                  <th className="py-2.5 px-3">Orders</th>
                  <th className="py-2.5 px-3">Revenue (₹)</th>
                  <th className="py-2.5 px-3 text-right">Revenue Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {report.categoryWiseOrders.slice(0, 8).map((cat, idx) => (
                  <tr key={cat.categoryId || idx} className="hover:bg-gray-50/60">
                    <td className="py-2.5 px-3 font-semibold text-gray-800">
                      {cat.categoryName}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">
                      {cat.ordersCount}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-gray-900">
                      ₹ {cat.revenue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-[#FF5C00] h-full rounded-full"
                            style={{ width: `${Math.min(100, cat.sharePercentage)}%` }}
                          />
                        </div>
                        <span className="font-bold text-gray-700 w-10 text-right">
                          {cat.sharePercentage}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Monthly Performance Trends (Last 12 Months) */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Monthly Business Performance</h3>
                <p className="text-[11px] text-gray-400">12-Month revenue trend and order fulfilment volume</p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[340px]">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-gray-50/80 text-gray-400 font-bold uppercase tracking-wider text-[10px] border-b border-gray-100 sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Month</th>
                  <th className="py-2.5 px-3">Enquiries</th>
                  <th className="py-2.5 px-3">Fulfilled</th>
                  <th className="py-2.5 px-3 text-right">Revenue (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {report.monthlyPerformance.map((m, idx) => (
                  <tr key={m.monthKey || idx} className="hover:bg-gray-50/60">
                    <td className="py-2.5 px-3 font-semibold text-gray-800">
                      {m.month}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600">
                      {m.enquiries}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-600">
                      {m.completedOrders}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-gray-900">
                      ₹ {m.revenue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Operational Matrices: Printing Production Summary & Courier Delivery Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Printing Status Summary */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Printing Production Summary</h3>
              <p className="text-[11px] text-gray-400">Live press queue and active offset machine runs</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-center">
              <span className="text-[11px] font-semibold text-gray-400 block">Waiting</span>
              <span className="text-lg font-black text-gray-700">{report.printingStatusSummary.waiting}</span>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-100 text-center">
              <span className="text-[11px] font-semibold text-orange-600 block">Started</span>
              <span className="text-lg font-black text-orange-600">{report.printingStatusSummary.started}</span>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-center">
              <span className="text-[11px] font-semibold text-blue-600 block">In Progress</span>
              <span className="text-lg font-black text-blue-600">{report.printingStatusSummary.inProgress}</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
              <span className="text-[11px] font-semibold text-emerald-600 block">Completed</span>
              <span className="text-lg font-black text-emerald-600">{report.printingStatusSummary.completed}</span>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-center">
              <span className="text-[11px] font-semibold text-amber-700 block">On Hold</span>
              <span className="text-lg font-black text-amber-700">{report.printingStatusSummary.onHold}</span>
            </div>
          </div>
        </div>

        {/* Courier Delivery Summary */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Courier Delivery Summary</h3>
              <p className="text-[11px] text-gray-400">Manifest statuses across all 8 logistics checkpoints</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
              <span className="text-[10px] font-bold text-emerald-700 uppercase block">Ready Dispatch</span>
              <span className="text-base font-black text-emerald-800">{report.courierDeliverySummary.readyForDispatch}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100">
              <span className="text-[10px] font-bold text-blue-700 uppercase block">Booked / Shipped</span>
              <span className="text-base font-black text-blue-800">
                {report.courierDeliverySummary.shipmentBooked + report.courierDeliverySummary.shipped}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100">
              <span className="text-[10px] font-bold text-indigo-700 uppercase block">In Transit</span>
              <span className="text-base font-black text-indigo-800">{report.courierDeliverySummary.inTransit}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-100">
              <span className="text-[10px] font-bold text-orange-700 uppercase block">Out For Delivery</span>
              <span className="text-base font-black text-orange-800">{report.courierDeliverySummary.outForDelivery}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-100/60 border border-emerald-200 col-span-2">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">Delivered Consignments</span>
              <span className="text-base font-black text-emerald-900">{report.courierDeliverySummary.delivered}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-100 col-span-2">
              <span className="text-[10px] font-bold text-red-600 uppercase block">Failed / Returned</span>
              <span className="text-base font-black text-red-700">
                {report.courierDeliverySummary.deliveryFailed + report.courierDeliverySummary.returned}
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
