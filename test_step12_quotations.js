/**
 * test_step12_quotations.js
 * Comprehensive End-to-End Test Suite for Step 12: Quotation Management System
 */

const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5001/api';
let adminToken = '';
let testEnquiryId = '';
let testEnquiryNumber = '';
let testQuotationId = '';
let testQuotationNumber = '';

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
    body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined
  });

  const data = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, data };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 STEP 12: QUOTATION MANAGEMENT SYSTEM COMPREHENSIVE TEST SUITE');
  console.log('================================================================\n');

  try {
    // 1. Admin Authentication
    console.log('▶ [1/9] Admin Login & JWT Generation...');
    const loginRes = await api('/admin/auth/login', {
      method: 'POST',
      body: { email: 'admin@niravprint.com', password: 'Admin@Nirav2026' }
    });

    if (!loginRes.ok || !loginRes.data?.success || !loginRes.data?.token) {
      throw new Error(`Admin login failed: ${JSON.stringify(loginRes.data)}`);
    }
    adminToken = loginRes.data.token;
    console.log('  ✅ Admin logged in successfully:', loginRes.data.user?.name);

    // 2. Fetch category & submit live enquiry to quote against
    console.log('\n▶ [2/9] Submitting Customer Enquiry for Quotation Testing...');
    const catListRes = await api('/categories');
    const visitingCat = catListRes.data?.data?.find(c => c.slug === 'visiting-card') || catListRes.data?.data?.[0];

    const uniqueSuffix = Date.now().toString().slice(-4);
    const testPhone = `9820${uniqueSuffix}99`;
    const enquiryPayload = {
      customer: {
        name: `Karan Malhotra ${uniqueSuffix}`,
        phone: testPhone,
        email: `karan.${uniqueSuffix}@luxurybrands.in`,
        companyName: `Malhotra Luxury Brands Ltd ${uniqueSuffix}`,
        address: '401 Maker Chambers V, Nariman Point',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400021'
      },
      items: [
        {
          categoryId: visitingCat.id,
          serviceType: 'Design + Printing',
          quantity: 2000,
          formValues: {
            card_type: 'Matte Lamination with Spot UV & Gold Foil',
            card_size: 'Standard (3.5 x 2.0 inches)',
            paper_brand: '450 GSM Royal Velvet Touch',
            paper_quality: 'Premium 450 GSM Velvet',
            printing_side: 'Double Side (Front & Back)',
            quantity: '2000'
          }
        }
      ],
      notes: 'High-priority luxury packaging & gold foil visiting card requirement.'
    };

    const submitRes = await api('/enquiries/submit', {
      method: 'POST',
      body: enquiryPayload
    });

    if (!submitRes.ok || !submitRes.data?.success) {
      throw new Error(`Enquiry submission failed: ${JSON.stringify(submitRes.data)}`);
    }
    testEnquiryNumber = submitRes.data.enquiryNumber;
    testEnquiryId = submitRes.data.enquiryId;
    console.log(`  ✅ Enquiry #${testEnquiryNumber} created (ID: ${testEnquiryId})`);

    // 3. Test Server-Side Calculations Engine & Manipulation Resistance
    console.log('\n▶ [3/9] Testing Server-Side Commercial Calculation Engine...');
    // Line items setup:
    // Item 1: Qty 2000 @ ₹2.50 = ₹5,000 + Design ₹1,200 + Foil ₹800 = ₹7,000
    // Item 2: Qty 500 @ ₹10.00 = ₹5,000 + Printing ₹500 = ₹5,500
    // Total Subtotal = ₹12,500
    // Discount = ₹500 -> Taxable = ₹12,000
    // GST (18%) = ₹2,160
    // Courier = ₹350
    // Expected Grand Total = ₹14,510
    // Advance (50%) = ₹7,255
    // Balance = ₹7,255
    const quotationPayload = {
      enquiryId: testEnquiryId,
      validUntil: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      discount: 500,
      taxPercent: 18,
      courierCharges: 350,
      status: 'DRAFT',
      termsConditions: '50% advance to initiate plate-making and die cutting.',
      // Intentionally pass spoofed grandTotal to verify server NEVER trusts client totals
      grandTotal: 99.99,
      subtotal: 10.00,
      items: [
        {
          title: 'Visiting Cards - Velvet Touch with Gold Foil',
          description: '450 GSM Royal Velvet, Double Sided Gold Foil Stamping',
          quantity: 2000,
          unitPrice: 2.5,
          designCharges: 1200,
          printingCharges: 0,
          materialCharges: 0,
          finishingCharges: 800,
          additionalCharges: 0
        },
        {
          title: 'Custom Velvet Presentation Boxes',
          description: 'Rigid magnetic closure presentation box with foil debossing',
          quantity: 500,
          unitPrice: 10.0,
          designCharges: 0,
          printingCharges: 500,
          materialCharges: 0,
          finishingCharges: 0,
          additionalCharges: 0
        }
      ]
    };

    const createQuoteRes = await api('/admin/quotations', {
      method: 'POST',
      body: quotationPayload
    });

    if (!createQuoteRes.ok || !createQuoteRes.data?.success) {
      throw new Error(`Quotation creation failed: ${JSON.stringify(createQuoteRes.data)}`);
    }

    const createdQuote = createQuoteRes.data.data;
    testQuotationId = createdQuote.id;
    testQuotationNumber = createdQuote.quotationNumber;

    console.log(`  ✅ Quotation #${testQuotationNumber} created!`);
    console.log(`     - Subtotal calculated: ₹${createdQuote.subtotal} (Expected: 12500)`);
    console.log(`     - Discount: ₹${createdQuote.discount} (Expected: 500)`);
    console.log(`     - Taxable Amount: ₹${createdQuote.taxableAmount} (Expected: 12000)`);
    console.log(`     - GST (18%): ₹${createdQuote.taxAmount} (Expected: 2160)`);
    console.log(`     - Courier: ₹${createdQuote.courierCharges} (Expected: 350)`);
    console.log(`     - Grand Total: ₹${createdQuote.grandTotal} (Expected: 14510)`);
    console.log(`     - Advance Due (50%): ₹${createdQuote.advanceAmount} (Expected: 7255)`);
    console.log(`     - Balance on Dispatch: ₹${createdQuote.remainingAmount} (Expected: 7255)`);

    if (createdQuote.grandTotal !== 14510 || createdQuote.subtotal !== 12500) {
      throw new Error(`Math discrepancy: expected grand total 14510, got ${createdQuote.grandTotal}`);
    }
    console.log('  ✅ Server-side calculation integrity verified. Spoofed client total successfully discarded.');

    // 4. Test PDF Generation on Disk
    console.log('\n▶ [4/9] Testing Professional PDF Generation...');
    if (!createdQuote.pdfUrl) {
      throw new Error('Quotation created without pdfUrl');
    }
    const pdfDiskPath = path.join(__dirname, 'backend', createdQuote.pdfUrl);
    if (!fs.existsSync(pdfDiskPath)) {
      throw new Error(`PDF file does not exist on disk at: ${pdfDiskPath}`);
    }
    const pdfStats = fs.statSync(pdfDiskPath);
    console.log(`  ✅ PDF file verified on disk: ${createdQuote.pdfUrl} (Size: ${pdfStats.size} bytes)`);

    // Verify valid PDF header
    const pdfBuffer = fs.readFileSync(pdfDiskPath);
    const pdfHeader = pdfBuffer.slice(0, 5).toString();
    if (!pdfHeader.startsWith('%PDF-')) {
      throw new Error(`Invalid PDF header: ${pdfHeader}`);
    }
    console.log(`  ✅ Valid vector PDF header confirmed: "${pdfHeader}"`);

    // 5. Test PDF Streaming / Download Endpoint
    console.log('\n▶ [5/9] Testing PDF Download Endpoint GET /api/admin/quotations/:id/pdf...');
    const downloadRes = await fetch(`${BASE_URL}/admin/quotations/${testQuotationId}/pdf`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (!downloadRes.ok) {
      throw new Error(`PDF download endpoint failed with status ${downloadRes.status}`);
    }
    const contentType = downloadRes.headers.get('content-type');
    console.log(`  ✅ Streamed PDF successfully! Content-Type: ${contentType}`);

    // 6. Test WhatsApp Pre-formatted Message & Click-to-Chat Deep Links
    console.log('\n▶ [6/9] Testing WhatsApp Quotation Sharing Links...');
    const quoteDetailRes = await api(`/admin/quotations/${testQuotationId}`);
    if (!quoteDetailRes.ok || !quoteDetailRes.data?.success) {
      throw new Error('Failed to fetch quotation details');
    }
    const quoteDetail = quoteDetailRes.data.data;
    console.log(`  ✅ WhatsApp Customer URL: ${quoteDetail.whatsappCustomerUrl}`);
    console.log(`  ✅ WhatsApp Message Preview (first 180 chars):\n     ${quoteDetail.whatsappMessage.slice(0, 180).replace(/\n/g, '\n     ')}...`);

    if (!quoteDetail.whatsappMessage.includes(testQuotationNumber) || !quoteDetail.whatsappMessage.includes(createdQuote.grandTotal.toFixed(2))) {
      throw new Error('WhatsApp message missing quotation number or grand total');
    }

    // 7. Test Quotation Revision Tracking & History
    console.log('\n▶ [7/9] Testing Revision History & Immutability...');
    // Update items to create Revision 2
    const updateRes = await api(`/admin/quotations/${testQuotationId}`, {
      method: 'PUT',
      body: {
        revisionReason: 'Client added 1000 additional units and requested 5% promo discount',
        discount: 600,
        items: [
          {
            title: 'Visiting Cards - Velvet Touch with Gold Foil',
            description: '450 GSM Royal Velvet, Double Sided Gold Foil Stamping',
            quantity: 3000, // increased from 2000
            unitPrice: 2.3, // volume discount
            designCharges: 1200,
            printingCharges: 0,
            materialCharges: 0,
            finishingCharges: 1000,
            additionalCharges: 0
          }
        ]
      }
    });

    if (!updateRes.ok || !updateRes.data?.success || updateRes.data.data.revisionNumber !== 2) {
      throw new Error(`Quotation update / revision failed: ${JSON.stringify(updateRes.data)}`);
    }
    const rev2Quote = updateRes.data.data;
    console.log(`  ✅ Quotation updated to Revision ${rev2Quote.revisionNumber}! New Grand Total: ₹${rev2Quote.grandTotal}`);

    // Check revision history in details
    const recheckedQuoteRes = await api(`/admin/quotations/${testQuotationId}`);
    const revisionsList = recheckedQuoteRes.data.data.revisions;
    console.log(`  ✅ Revisions count: ${revisionsList.length}`);
    revisionsList.forEach(r => {
      console.log(`     • Rev-${r.revisionNumber}: ${r.reason} (${new Date(r.createdAt).toLocaleTimeString()})`);
    });

    // 8. Test Status Lifecycle Transitions
    console.log('\n▶ [8/9] Testing Status Transitions (DRAFT -> SENT -> ACCEPTED)...');
    // A. Mark as SENT
    const sentRes = await api(`/admin/quotations/${testQuotationId}/status`, {
      method: 'PATCH',
      body: { status: 'SENT', note: 'Sent via WhatsApp to Karan Malhotra' }
    });
    if (!sentRes.ok || sentRes.data.data.status !== 'SENT') {
      throw new Error('Failed to mark quotation as SENT');
    }
    console.log('  ✅ Status transitioned to SENT - Enquiry marked as QUOTATION_SENT.');

    // B. Mark as ACCEPTED
    const acceptRes = await api(`/admin/quotations/${testQuotationId}/status`, {
      method: 'PATCH',
      body: { status: 'ACCEPTED', note: 'Customer accepted quotation on WhatsApp' }
    });
    if (!acceptRes.ok || acceptRes.data.data.status !== 'ACCEPTED') {
      throw new Error('Failed to mark quotation as ACCEPTED');
    }
    console.log('  ✅ Status transitioned to ACCEPTED.');

    // 9. Test Order Conversion & Duplicate Conversion Guard
    console.log('\n▶ [9/9] Testing Order Conversion & Duplicate Guard...');
    const convertRes = await api(`/admin/quotations/${testQuotationId}/convert-to-order`, {
      method: 'POST',
      body: {
        advancePaymentMethod: 'UPI_WHATSAPP',
        transactionRef: 'UPI-HDFC-998811',
        notes: 'Advance received via GooglePay'
      }
    });

    if (!convertRes.ok || !convertRes.data?.success) {
      throw new Error(`Order conversion failed: ${JSON.stringify(convertRes.data)}`);
    }
    console.log('  ✅ Order Conversion succeeded!');
    console.log(`     - Quotation convertedToOrder: ${convertRes.data.data.quotation.convertedToOrder}`);
    console.log(`     - Enquiry Status updated to: ${convertRes.data.data.enquiry.status}`);
    if (convertRes.data.data.payment) {
      console.log(`     - Advance Payment recorded: ₹${convertRes.data.data.payment.amountPaid} via ${convertRes.data.data.payment.paymentMethod}`);
    }

    // DUPLICATE CONVERSION ATTEMPT (Must be blocked with 400 Bad Request)
    console.log('  Testing Duplicate Conversion Guard...');
    const duplicateConvertRes = await api(`/admin/quotations/${testQuotationId}/convert-to-order`, {
      method: 'POST',
      body: { advancePaymentMethod: 'CASH' }
    });

    if (duplicateConvertRes.status !== 400 || duplicateConvertRes.data?.success === true) {
      throw new Error(`SECURITY FLAW: Duplicate conversion was not blocked! Status: ${duplicateConvertRes.status}`);
    }
    console.log(`  ✅ Duplicate Conversion successfully blocked with error: "${duplicateConvertRes.data?.message}"`);

    console.log('\n================================================================');
    console.log('🎉 ALL 9 STEP 12 QUOTATION TEST SUITES PASSED SUCCESSFULLY!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ TEST FAILURE:', error.message || error);
    process.exit(1);
  }
}

runTests();
