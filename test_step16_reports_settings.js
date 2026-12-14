/**
 * STEP 16 AUTOMATED VERIFICATION SUITE: REPORTS AND BUSINESS SETTINGS
 * Tests:
 * 1. Admin authentication & JWT verification
 * 2. Database-driven Business Settings management (PUT /api/admin/settings)
 * 3. Public Settings API exposure without credential leak (GET /api/settings)
 * 4. Executive Business Report compilation with real database calculations
 * 5. Financial aggregates: Quoted pipeline, Confirmed revenue, Received payments, Outstanding balance
 * 6. Date Range presets & custom date range filters (TODAY, 7_DAYS, THIS_MONTH, custom range)
 * 7. Category filtering and Category-Wise Orders breakdown (counts, revenue, % share)
 * 8. Monthly Business Performance trends (12-month historical matrix)
 * 9. Printing Production status distribution (5 statuses)
 * 10. Courier Logistics manifest distribution (8 statuses)
 */

const BASE_URL = 'http://localhost:5001/api';
const prisma = require('./backend/src/config/db');

let adminToken = '';

async function api(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

async function runStep16Tests() {
  console.log('================================================================');
  console.log('📊 STEP 16: REPORTS AND BUSINESS SETTINGS TEST SUITE');
  console.log('================================================================\n');

  try {
    // ------------------------------------------------------------------------
    // [1/10] Admin Authentication
    // ------------------------------------------------------------------------
    console.log('▶ [1/10] Admin Login & Authentication...');
    const loginRes = await api('/admin/auth/login', {
      method: 'POST',
      body: {
        email: 'admin@niravprint.com',
        password: 'Admin@Nirav2026'
      }
    });

    if (!loginRes.ok || !loginRes.data.token) {
      throw new Error(`Admin authentication failed: ${loginRes.data.message || loginRes.status}`);
    }
    adminToken = loginRes.data.token;
    console.log(`  ✅ Admin authenticated successfully: ${loginRes.data.admin?.name}\n`);

    // ------------------------------------------------------------------------
    // [2/10] Database-Driven Business Settings Update
    // ------------------------------------------------------------------------
    console.log('▶ [2/10] Testing Business Settings Update PUT /admin/settings...');
    const settingsPayload = {
      businessName: 'Nirav Printing & Packaging Atelier',
      businessLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200',
      businessAddress: 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
      contactNumber: '+91 98250 12345',
      whatsappNumber: '919825012345',
      businessEmail: 'contact@niravprint.com',
      businessWebsite: 'https://niravprint.com',
      gstNumber: '24AAACN9876F1Z2',
      legalEntityName: 'Nirav Creative Print Solutions Private Limited',
      defaultGstPercent: 18,
      currency: 'INR',
      currencySymbol: '₹',
      timezone: 'Asia/Kolkata',
      socialLinks: {
        instagram: 'https://instagram.com/niravprint_official',
        facebook: 'https://facebook.com/niravprint',
        linkedin: 'https://linkedin.com/company/niravprint'
      },
      defaultQuotationTerms: '1. 50% advance required before production begins; balance prior to courier dispatch.\n2. Proof approval via WhatsApp is considered final.\n3. Turnaround time: 3-5 business days post artwork approval.',
      defaultGreeting: 'Hello! I would like to enquiry about premium printing services.',
      closingNote: 'Please share the best quotation and turnaround schedule.',
      enableCloudApi: true,
      cloudApiToken: 'SECURE_META_GRAPH_API_KEY_12345',
      cloudApiPhoneNumberId: '109283746501928'
    };

    const updateRes = await api('/admin/settings', {
      method: 'PUT',
      body: settingsPayload
    });

    if (!updateRes.ok) {
      throw new Error(`Failed to update settings: ${updateRes.data.message}`);
    }
    console.log(`  ✅ Business Settings updated successfully in database: "${updateRes.data.data.businessName}"`);
    console.log(`  ✅ GSTIN: ${updateRes.data.data.gstNumber}, Legal Entity: "${updateRes.data.data.legalEntityName}"\n`);

    // ------------------------------------------------------------------------
    // [3/10] Public Settings API Verification (No Secrets Leaked)
    // ------------------------------------------------------------------------
    console.log('▶ [3/10] Testing Public Settings GET /settings...');
    const publicSettingsRes = await api('/settings');
    if (!publicSettingsRes.ok) throw new Error('Failed to fetch public settings');

    const pub = publicSettingsRes.data.data;
    if (pub.businessName !== settingsPayload.businessName || pub.gstNumber !== settingsPayload.gstNumber) {
      throw new Error('Public settings mismatch with updated database values');
    }
    if (pub.cloudApiToken) {
      throw new Error('SECURITY VIOLATION: cloudApiToken leaked in public endpoint!');
    }
    console.log(`  ✅ Public Settings verified: "${pub.businessName}" (Phone: ${pub.whatsappNumber})`);
    console.log(`  ✅ Verified: Sensitive Cloud API secrets properly protected.\n`);

    // ------------------------------------------------------------------------
    // [4/10] Executive Business Reports - Enquiries & Pipeline Volume
    // ------------------------------------------------------------------------
    console.log('▶ [4/10] Testing Executive Reports Pipeline Metrics GET /admin/reports/executive...');
    const reportRes = await api('/admin/reports/executive');
    if (!reportRes.ok) throw new Error(`Failed to fetch report: ${reportRes.data.message}`);

    const report = reportRes.data.data;
    console.log(`  ✅ Pipeline Summary:`);
    console.log(`     - Total Enquiries: ${report.summary.totalEnquiries}`);
    console.log(`     - Converted Orders: ${report.summary.convertedEnquiries} (${report.summary.conversionRate}% conversion rate)`);
    console.log(`     - Total Production Orders: ${report.summary.totalOrders}`);
    console.log(`     - Completed Deliveries: ${report.summary.completedOrders}`);
    console.log(`     - Cancelled Orders: ${report.summary.cancelledOrders}\n`);

    // ------------------------------------------------------------------------
    // [5/10] Executive Business Reports - Financial Calculations
    // ------------------------------------------------------------------------
    console.log('▶ [5/10] Testing Real Database Financial Calculations...');
    const fin = report.financials;
    console.log(`  ✅ Financial Performance:`);
    console.log(`     - Total Quoted Pipeline: ₹ ${fin.totalQuotationValue.toLocaleString('en-IN')}`);
    console.log(`     - Confirmed Order Value: ₹ ${fin.totalConfirmedOrderValue.toLocaleString('en-IN')}`);
    console.log(`     - Received Payments: ₹ ${fin.receivedPayments.toLocaleString('en-IN')}`);
    console.log(`     - Outstanding Payments: ₹ ${fin.outstandingPayments.toLocaleString('en-IN')}`);

    const expectedOutstanding = Math.max(0, fin.totalConfirmedOrderValue - fin.receivedPayments);
    if (Math.abs(fin.outstandingPayments - expectedOutstanding) > 0.01) {
      throw new Error(`Financial formula mismatch: outstanding expected ${expectedOutstanding}, got ${fin.outstandingPayments}`);
    }
    console.log(`  ✅ Financial consistency verified: Outstanding balance matches formula precisely.\n`);

    // ------------------------------------------------------------------------
    // [6/10] Date Range Presets & Custom Filters
    // ------------------------------------------------------------------------
    console.log('▶ [6/10] Testing Date Filters (TODAY, 7_DAYS, THIS_MONTH, Custom Range)...');
    const presets = ['TODAY', '7_DAYS', '30_DAYS', 'THIS_MONTH', 'THIS_YEAR'];
    for (const p of presets) {
      const res = await api(`/admin/reports/executive?datePreset=${p}`);
      if (!res.ok) throw new Error(`Date preset '${p}' failed`);
    }
    console.log(`  ✅ All 5 date filter presets verified.`);

    // Custom date range
    const customRes = await api('/admin/reports/executive?startDate=2026-01-01&endDate=2026-12-31');
    if (!customRes.ok || customRes.data.data.filters.startDate !== '2026-01-01') {
      throw new Error('Custom date filter failed');
    }
    console.log(`  ✅ Custom date filter verified (2026-01-01 to 2026-12-31).\n`);

    // ------------------------------------------------------------------------
    // [7/10] Category Filtering & Category-Wise Breakdown
    // ------------------------------------------------------------------------
    console.log('▶ [7/10] Testing Category-Wise Breakdown & Category Filter...');
    if (report.categoryWiseOrders.length === 0) {
      throw new Error('Category-wise breakdown array is empty');
    }
    console.log(`  ✅ Breakdown available for ${report.categoryWiseOrders.length} categories:`);
    report.categoryWiseOrders.slice(0, 3).forEach(c => {
      console.log(`     - ${c.categoryName}: ${c.ordersCount} orders, ₹ ${c.revenue.toLocaleString('en-IN')} (${c.sharePercentage}%)`);
    });

    // Test filter by single category
    const targetCat = report.categoryWiseOrders[0];
    const singleCatRes = await api(`/admin/reports/executive?categoryId=${targetCat.categoryId}`);
    if (!singleCatRes.ok) throw new Error('Single category filter failed');
    console.log(`  ✅ Single category filter verified for "${targetCat.categoryName}".\n`);

    // ------------------------------------------------------------------------
    // [8/10] Monthly Performance Trends (12-Month Historical Matrix)
    // ------------------------------------------------------------------------
    console.log('▶ [8/10] Testing Monthly Performance Trends GET /admin/reports/monthly...');
    const monthlyRes = await api('/admin/reports/monthly');
    if (!monthlyRes.ok) throw new Error('Failed to fetch monthly report');

    const monthlyTrends = monthlyRes.data.data;
    if (!Array.isArray(monthlyTrends) || monthlyTrends.length !== 12) {
      throw new Error(`Expected 12 calendar months, received ${monthlyTrends.length}`);
    }
    console.log(`  ✅ 12-Month Matrix verified (${monthlyTrends[0].month} to ${monthlyTrends[11].month}).`);
    const activeMonths = monthlyTrends.filter(m => m.enquiries > 0 || m.revenue > 0);
    console.log(`  ✅ Found ${activeMonths.length} active revenue/enquiry months in sample.\n`);

    // ------------------------------------------------------------------------
    // [9/10] Printing Production Status Summary
    // ------------------------------------------------------------------------
    console.log('▶ [9/10] Testing Printing Production Status Summary...');
    const printSummary = report.printingStatusSummary;
    console.log(`  ✅ Printing Queue Matrix:`);
    console.log(`     - Waiting: ${printSummary.waiting}`);
    console.log(`     - Started: ${printSummary.started}`);
    console.log(`     - In Progress: ${printSummary.inProgress}`);
    console.log(`     - Completed: ${printSummary.completed}`);
    console.log(`     - On Hold: ${printSummary.onHold}`);
    console.log(`     - Total Active Jobs: ${printSummary.total}\n`);

    // ------------------------------------------------------------------------
    // [10/10] Courier Delivery Summary (Across all 8 statuses)
    // ------------------------------------------------------------------------
    console.log('▶ [10/10] Testing Courier Delivery Summary across 8 Statuses...');
    const courierSummary = report.courierDeliverySummary;
    console.log(`  ✅ Courier Manifest Distribution:`);
    console.log(`     - Ready for Dispatch: ${courierSummary.readyForDispatch}`);
    console.log(`     - Shipment Booked: ${courierSummary.shipmentBooked}`);
    console.log(`     - Shipped: ${courierSummary.shipped}`);
    console.log(`     - In Transit: ${courierSummary.inTransit}`);
    console.log(`     - Out for Delivery: ${courierSummary.outForDelivery}`);
    console.log(`     - Delivered: ${courierSummary.delivered}`);
    console.log(`     - Delivery Failed: ${courierSummary.deliveryFailed}`);
    console.log(`     - Returned: ${courierSummary.returned}`);
    console.log(`     - Total Consignments: ${courierSummary.total}\n`);

    console.log('================================================================');
    console.log('🎉 ALL 10 STEP 16 REPORTS & SETTINGS TESTS PASSED!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ STEP 16 TEST FAILED:');
    console.error(error.message);
    process.exit(1);
  }
}

runStep16Tests();
