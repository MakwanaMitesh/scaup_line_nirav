import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, MessageSquare, Printer, CheckCircle2, Truck, ArrowRight, Clock, Box } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import MetricCards from '../components/MetricCards';
import BoardView from '../components/BoardView';
import OrderDetailModal from '../components/OrderDetailModal';
import StatusBadge from '../components/StatusBadge';
import { features } from '../config/features';

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchDashboardData = () => {
    setLoading(true);
    Promise.all([
      axios.get(`/api/admin/enquiries${search ? `?search=${encodeURIComponent(search)}` : ''}`),
      axios.get('/api/admin/dashboard/stats')
    ])
      .then(([ordersRes, statsRes]) => {
        if (ordersRes.data.success) {
          setOrders(ordersRes.data.data);
        }
        if (statsRes.data.success) {
          setDashboardData(statsRes.data.data);
        }
      })
      .catch(err => console.error("Error fetching dashboard:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardData();
  }, [search]);

  return (
    <AdminLayout
      breadcrumbs={["Overview", "Dashboard"]}
      searchValue={search}
      onSearchChange={setSearch}
    >
      {/* 1. Metric Cards (Order Overview + Revenue Arc + 6 Detailed Counters) */}
      <MetricCards metrics={dashboardData?.metrics} />

      {/* 2. Quick Action Buttons Row */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAECF0] shadow-sm flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#101828] uppercase tracking-wider">Quick Actions:</span>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => window.open('https://wa.me/919876543210', '_blank')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] shadow-sm"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
            <span>Open WhatsApp Chat</span>
          </button>

          <button
            onClick={() => window.location.href = `${import.meta.env.BASE_URL}categories`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] shadow-sm"
          >
            <Box className="w-3.5 h-3.5 text-[#FF5C00]" />
            <span>Manage Categories</span>
          </button>

          {/* Orders: switched off for now (config/features.js) */}
          {features.orders && (
          <button
            onClick={() => alert('Select any card below to open the complete operations dialog.')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#101828] hover:bg-[#1f2d3d] text-white rounded-xl text-xs font-semibold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Process Active Job</span>
          </button>
          )}
        </div>
      </div>

      {/* 3. 4-Column Board View matching the screenshot */}
      {/* Orders: switched off for now (config/features.js) */}
      {features.orders && (
        <BoardView
          orders={orders}
          onSelectOrder={(order) => setSelectedOrder(order)}
          onAddOrder={() => alert('New Order Dialog')}
        />
      )}

      {/* 4. Recent Enquiries & Category-wise Summary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recent Enquiries List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-[#101828]">Recent Enquiries</h3>
              <p className="text-[11px] text-[#667085]">Live stream from PostgreSQL customer submissions</p>
            </div>
            <span className="text-xs font-bold text-[#FF5C00]">{dashboardData?.recentEnquiries?.length || 0} recent</span>
          </div>

          <div className="space-y-3">
            {dashboardData?.recentEnquiries?.map((enq) => {
              const firstItem = enq.items && enq.items[0];
              const dateStr = new Date(enq.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              });

              return (
                <div
                  key={enq.id}
                  onClick={() => setSelectedOrder(enq)}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EAECF0] hover:border-[#FF5C00]/40 hover:bg-[#FAFBFC] transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#FFF4EE] text-[#FF5C00] flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {enq.enquiryNumber.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-x-2 flex-wrap">
                        <span className="font-bold text-xs text-[#101828] group-hover:text-[#FF5C00] transition-colors truncate">
                          {enq.customer?.name}
                        </span>
                        <span className="text-[11px] text-[#667085] truncate">
                          ({enq.customer?.companyName || 'Individual'})
                        </span>
                      </div>
                      <span className="text-[11px] text-[#667085] block truncate max-w-xs">
                        {firstItem?.category?.name || 'Custom'} • {enq.enquiryNumber}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right shrink-0">
                    <StatusBadge status={enq.status} text={enq.status} />
                    <span className="text-[11px] text-[#98A2B3] hidden sm:inline">{dateStr}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category-Wise Enquiry Breakdown */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EAECF0] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#101828] mb-1">Category-Wise Volume</h3>
            <p className="text-[11px] text-[#667085] mb-4">Highest volume products by enquiries submitted</p>

            <div className="space-y-4">
              {dashboardData?.categorySummary?.map((cat, idx) => (
                <div key={cat.categoryId || idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#344054]">{cat.name}</span>
                    <span className="font-bold text-[#101828]">{cat.count} enquiries</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(cat.count * 20, 100)}%` }}
                      className={`h-full rounded-full ${
                        idx === 0 ? 'bg-[#FF5C00]' : idx === 1 ? 'bg-[#2F65F6]' : idx === 2 ? 'bg-[#10B981]' : 'bg-purple-500'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAECF0] text-center mt-6">
            <span className="text-xs text-[#667085]">
              Real-time calculations across active PostgreSQL items
            </span>
          </div>
        </div>

      </div>

      {/* Operational Modal */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onRefresh={() => {
            fetchDashboardData();
            axios.get(`/api/admin/enquiries/${selectedOrder.id}`)
              .then(r => setSelectedOrder(r.data.data))
              .catch(() => setSelectedOrder(null));
          }}
        />
      )}
    </AdminLayout>
  );
}
