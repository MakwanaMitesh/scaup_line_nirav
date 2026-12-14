/**
 * test_step13_design_management.js
 * End-to-end verification for Step 13: Design Management and Customer Approval Workflow
 */

const BASE_URL = 'http://localhost:5001/api';
let adminToken = '';
let testEnquiryId = '';
let testEnquiryNumber = '';
let rev1Id = '';
let rev2Id = '';
let testQuotationId = '';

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
  console.log('🎨 STEP 13: DESIGN MANAGEMENT & CUSTOMER APPROVAL TEST SUITE');
  console.log('================================================================\n');

  try {
    // 1. Admin Authentication
    console.log('▶ [1/10] Admin Login & JWT Generation...');
    const loginRes = await api('/admin/auth/login', {
      method: 'POST',
      body: { email: 'admin@niravprint.com', password: 'Admin@Nirav2026' }
    });

    if (!loginRes.ok || !loginRes.data?.success || !loginRes.data?.token) {
      throw new Error(`Admin login failed: ${JSON.stringify(loginRes.data)}`);
    }
    adminToken = loginRes.data.token;
    console.log('  ✅ Admin authenticated successfully:', loginRes.data.user?.name);

    // 2. Submit customer enquiry with DESIGN_AND_PRINTING service
    console.log('\n▶ [2/10] Submitting Customer Enquiry with Design + Printing Service...');
    const catListRes = await api('/categories');
    const visitingCat = catListRes.data?.data?.find(c => c.slug === 'visiting-card') || catListRes.data?.data?.[0];

    const uniqueSuffix = Date.now().toString().slice(-4);
    const testPhone = `9821${uniqueSuffix}55`;
    const submitRes = await api('/enquiries/submit', {
      method: 'POST',
      body: {
        customer: {
          name: `Ananya Roy ${uniqueSuffix}`,
          phone: testPhone,
          email: `ananya.${uniqueSuffix}@roystudios.com`,
          companyName: `Roy Couture Studios ${uniqueSuffix}`,
          address: 'Suite 14, High Street Phoenix',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400013'
        },
        items: [
          {
            categoryId: visitingCat.id,
            serviceType: 'Design + Printing',
            quantity: 1000,
            formValues: {
              card_type: 'Matte Lamination with Spot UV',
              card_size: 'Standard (3.5 x 2.0 inches)',
              paper_brand: '350 GSM Art Card',
              paper_quality: 'Premium 450 GSM Velvet',
              printing_side: 'Double Side (Front & Back)',
              quantity: '1000'
            }
          }
        ],
        notes: 'Need bespoke branding concept for couture launch.'
      }
    });

    if (!submitRes.ok || !submitRes.data?.success) {
      throw new Error(`Enquiry submission failed: ${JSON.stringify(submitRes.data)}`);
    }
    testEnquiryNumber = submitRes.data.enquiryNumber;
    testEnquiryId = submitRes.data.enquiryId;
    console.log(`  ✅ Enquiry #${testEnquiryNumber} created (ID: ${testEnquiryId})`);

    // Create and accept a quotation for advance payment verification later
    const quoteRes = await api('/admin/quotations', {
      method: 'POST',
      body: {
        enquiryId: testEnquiryId,
        discount: 0,
        advanceAmount: 2500,
        items: [{ title: 'Visiting Card Design + Print', quantity: 1000, unitPrice: 5 }]
      }
    });
    testQuotationId = quoteRes.data.data.id;

    // 3. View Orders Requiring Design
    console.log('\n▶ [3/10] Testing View Orders Requiring Design GET /api/admin/designs...');
    const designsRes = await api(`/admin/designs?search=${testEnquiryNumber}`);
    if (!designsRes.ok || !designsRes.data?.success || designsRes.data.data.length === 0) {
      throw new Error(`Enquiry #${testEnquiryNumber} not found in design orders`);
    }
    const orderObj = designsRes.data.data[0];
    console.log(`  ✅ Found design order: #${orderObj.enquiryNumber} (Design Status: ${orderObj.designStatus})`);
    console.log(`  ✅ Pipeline Stats: Total ${designsRes.data.stats.totalRequiringDesign}, In Progress: ${designsRes.data.stats.inProgressCount}`);

    // 4. Upload First Design Proof (v1)
    console.log('\n▶ [4/10] Testing Upload First Design (Version 1)...');
    const uploadV1Res = await api(`/admin/designs/${testEnquiryId}/revisions`, {
      method: 'POST',
      body: {
        designerName: 'Senior Typographer Neha',
        previewUrls: [
          'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80',
          'http://localhost:5001/uploads/sample_artwork_v1.pdf'
        ],
        sourceFileUrl: 'https://storage.googleapis.com/nirav-assets/roy_couture_v1.cdr',
        internalNotes: 'Initial minimalist concept with blind debossing and gold foil typography.',
        status: 'SENT_FOR_APPROVAL'
      }
    });

    if (!uploadV1Res.ok || !uploadV1Res.data?.success) {
      throw new Error(`Upload v1 failed: ${JSON.stringify(uploadV1Res.data)}`);
    }
    const rev1 = uploadV1Res.data.data;
    rev1Id = rev1.id;
    console.log(`  ✅ Design Version #${rev1.versionNumber} uploaded successfully (Rev ID: ${rev1Id})`);
    console.log(`     - Status: ${rev1.status}`);
    console.log(`     - Designer: ${rev1.designerName}`);
    console.log(`     - Previews attached: ${rev1.previewUrls.length}`);

    // 5. Share Design via WhatsApp
    console.log('\n▶ [5/10] Testing Share Design Proof through WhatsApp...');
    const shareRes = await api(`/admin/designs/${rev1Id}/share-whatsapp`, { method: 'POST' });
    if (!shareRes.ok || !shareRes.data?.success) {
      throw new Error(`WhatsApp share record failed: ${JSON.stringify(shareRes.data)}`);
    }
    console.log('  ✅ Design proof shared via WhatsApp timestamp recorded:', shareRes.data.data.sharedAt);

    // Verify WhatsApp prefilled message in design history
    const historyRes = await api(`/admin/designs/${testEnquiryId}`);
    if (!historyRes.ok || !historyRes.data?.data?.whatsappUrl) {
      throw new Error('Design history missing whatsappUrl');
    }
    console.log('  ✅ Formatted WhatsApp Approval Message generated:');
    console.log(`     ${historyRes.data.data.whatsappMessage.slice(0, 160).replace(/\n/g, '\n     ')}...`);

    // 6. Record Customer Feedback (Customer requests revision)
    console.log('\n▶ [6/10] Testing Record Customer Feedback (Revision Requested)...');
    const feedbackText = 'Client requested: Change font to Didot Serif and increase letter spacing by 15%. Make card size slightly narrower.';
    const feedbackRes = await api(`/admin/designs/${rev1Id}/feedback`, {
      method: 'POST',
      body: { feedback: feedbackText }
    });

    if (!feedbackRes.ok || !feedbackRes.data?.success || feedbackRes.data.data.status !== 'REVISION_REQUESTED') {
      throw new Error(`Recording customer feedback failed: ${JSON.stringify(feedbackRes.data)}`);
    }
    console.log('  ✅ Customer feedback logged! Status updated to REVISION_REQUESTED.');

    // 7. Upload Revised Design (v2)
    console.log('\n▶ [7/10] Testing Upload Revised Corrected Design (Version 2)...');
    const uploadV2Res = await api(`/admin/designs/${testEnquiryId}/revisions`, {
      method: 'POST',
      body: {
        designerName: 'Senior Typographer Neha',
        previewUrls: ['https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80'],
        sourceFileUrl: 'https://storage.googleapis.com/nirav-assets/roy_couture_v2_final.cdr',
        internalNotes: 'Updated with Didot font and 15% expanded tracking per client WhatsApp feedback.',
        status: 'SENT_FOR_APPROVAL'
      }
    });

    if (!uploadV2Res.ok || !uploadV2Res.data?.success || uploadV2Res.data.data.versionNumber !== 2) {
      throw new Error(`Upload v2 failed: ${JSON.stringify(uploadV2Res.data)}`);
    }
    const rev2 = uploadV2Res.data.data;
    rev2Id = rev2.id;
    console.log(`  ✅ Design Version #${rev2.versionNumber} uploaded! Sequential versioning verified.`);

    // 8. STRICT PRINT BLOCK ENFORCEMENT: Printing must NOT start when design is unapproved!
    console.log('\n▶ [8/10] Testing STRICT Print Block Enforcement before Approval...');
    const unapprovedPrintAttempt = await api(`/admin/printing/${testEnquiryId}`, {
      method: 'PUT',
      body: {
        printerName: 'Heidelberg XL 75',
        status: 'RUNNING',
        printedQty: 50
      }
    });

    if (unapprovedPrintAttempt.status !== 400 || unapprovedPrintAttempt.data?.success === true) {
      throw new Error(`SECURITY VIOLATION: Printing was permitted without explicit design approval! Status: ${unapprovedPrintAttempt.status}`);
    }
    console.log(`  ✅ Print Block Enforcement successfully intercepted premature print:`);
    console.log(`     Error Message: "${unapprovedPrintAttempt.data?.message}"`);

    // 9. Record Explicit Customer Design Approval
    console.log('\n▶ [9/10] Testing Record Explicit Customer Approval...');
    const approveRes = await api(`/admin/designs/${rev2Id}/approve`, {
      method: 'POST',
      body: { approvalNotes: 'Customer confirmed: "APPROVED! Looks gorgeous, please proceed with printing."' }
    });

    if (!approveRes.ok || !approveRes.data?.success || approveRes.data.data.status !== 'APPROVED') {
      throw new Error(`Design approval failed: ${JSON.stringify(approveRes.data)}`);
    }
    console.log(`  ✅ Design Version #${rev2.versionNumber} EXPLICITLY APPROVED!`);
    console.log(`     - approvedByAdmin: ${approveRes.data.data.approvedByAdmin}`);
    console.log(`     - approvedAt: ${approveRes.data.data.approvedAt}`);

    // Verify Enquiry designStatus is APPROVED
    const verifyEnq = await api(`/admin/designs/${testEnquiryId}`);
    if (verifyEnq.data.data.enquiry.designStatus !== 'APPROVED') {
      throw new Error(`Enquiry designStatus not updated to APPROVED: ${verifyEnq.data.data.enquiry.designStatus}`);
    }
    console.log('  ✅ Enquiry designStatus confirmed as APPROVED in PostgreSQL.');

    // 10. Record Advance Payment and Verify Printing Now Starts Cleanly
    console.log('\n▶ [10/10] Testing Print Start with Approved Design & Recorded Advance Payment...');
    // A. Record advance payment
    const payRes = await api('/admin/payments', {
      method: 'POST',
      body: {
        quotationId: testQuotationId,
        amountPaid: 2500,
        paymentMethod: 'UPI_WHATSAPP',
        transactionRef: 'UPI-ROY-9021'
      }
    });
    if (!payRes.ok || !payRes.data?.success) {
      throw new Error('Payment recording failed');
    }
    console.log('  ✅ Advance payment of ₹2,500 recorded.');

    // B. Now start printing press
    const authorizedPrintRes = await api(`/admin/printing/${testEnquiryId}`, {
      method: 'PUT',
      body: {
        printerName: 'Heidelberg Speedmaster XL 75',
        plateSetup: '4-Color Offset + Spot UV Polymer Plate',
        paperType: '450 GSM Royal Velvet Art Card',
        totalQuantity: 1000,
        printedQty: 100,
        status: 'RUNNING',
        operatorNotes: 'Press running smoothly. Color density verified against approved proof.'
      }
    });

    if (!authorizedPrintRes.ok || !authorizedPrintRes.data?.success) {
      throw new Error(`Authorized print start failed: ${JSON.stringify(authorizedPrintRes.data)}`);
    }
    console.log('  ✅ Printing started successfully! Offset press running with approved artwork proof.');

    console.log('\n================================================================');
    console.log('🎉 ALL 10 STEP 13 DESIGN MANAGEMENT TEST SUITES PASSED!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ TEST FAILURE:', error.message || error);
    process.exit(1);
  }
}

runTests();
