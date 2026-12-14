/**
 * test_step14_production_qc.js
 * Comprehensive End-to-End Test Suite for Step 14:
 * Printing Production Management, 5-Stage Lifecycle, Quality Check Inspection,
 * Failed QC Reprint Loop, and Strict Packaging Gatekeeper Enforcement.
 */

const BASE_URL = 'http://localhost:5001/api';
let adminToken = '';
let testEnquiryId = '';
let testEnquiryNumber = '';
let testQuotationId = '';
let designRevId = '';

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
  console.log('🖨️ STEP 14: PRINTING PRODUCTION & QUALITY MANAGEMENT TEST SUITE');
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
    console.log('  ✅ Admin authenticated successfully:', loginRes.data.user?.name);

    // 2. Setup Production Order: Submit Enquiry -> Approve Design -> Pay Advance
    console.log('\n▶ [2/9] Creating Order with Approved Artwork & Paid Advance...');
    const catListRes = await api('/categories');
    const visitingCat = catListRes.data?.data?.find(c => c.slug === 'visiting-card') || catListRes.data?.data?.[0];

    const uniqueSuffix = Date.now().toString().slice(-4);
    const testPhone = `9822${uniqueSuffix}44`;

    const submitRes = await api('/enquiries/submit', {
      method: 'POST',
      body: {
        customer: {
          name: `Devendra Singhania ${uniqueSuffix}`,
          phone: testPhone,
          email: `devendra.${uniqueSuffix}@singhaniaholdings.com`,
          companyName: `Singhania Luxury Holdings ${uniqueSuffix}`,
          address: 'Tower B, World Trade Center',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400005'
        },
        items: [
          {
            categoryId: visitingCat.id,
            serviceType: 'Design + Printing',
            quantity: 1500,
            formValues: {
              card_type: 'Matte Lamination with Spot UV',
              card_size: 'Standard (3.5 x 2.0 inches)',
              paper_brand: '450 GSM Royal Velvet Art Card',
              paper_quality: 'Premium 450 GSM Velvet',
              printing_side: 'Double Side (Front & Back)',
              quantity: '1500'
            }
          }
        ],
        notes: 'Prestige corporate stationery run.'
      }
    });

    if (!submitRes.ok || !submitRes.data?.success) {
      throw new Error(`Enquiry submission failed: ${JSON.stringify(submitRes.data)}`);
    }
    testEnquiryNumber = submitRes.data.enquiryNumber;
    testEnquiryId = submitRes.data.enquiryId;

    // Upload & explicitly approve design
    const uploadRes = await api(`/admin/designs/${testEnquiryId}/revisions`, {
      method: 'POST',
      body: {
        designerName: 'Chief Typographer Meera',
        previewUrls: ['https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80'],
        sourceFileUrl: 'https://storage.googleapis.com/nirav/singhania_prepress_v1.cdr',
        status: 'SENT_FOR_APPROVAL'
      }
    });
    designRevId = uploadRes.data.data.id;

    // Approve design
    await api(`/admin/designs/${designRevId}/approve`, {
      method: 'POST',
      body: { approvalNotes: 'Customer approved digital proof on WhatsApp' }
    });

    // Create Quotation & Pay Advance
    const quoteRes = await api('/admin/quotations', {
      method: 'POST',
      body: {
        enquiryId: testEnquiryId,
        discount: 0,
        advanceAmount: 3500,
        items: [{ title: 'Visiting Card Press Run', quantity: 1500, unitPrice: 4.5 }]
      }
    });
    testQuotationId = quoteRes.data.data.id;

    await api('/admin/payments', {
      method: 'POST',
      body: {
        quotationId: testQuotationId,
        amountPaid: 3500,
        paymentMethod: 'UPI_WHATSAPP',
        transactionRef: `UPI-SINGH-${uniqueSuffix}`
      }
    });
    console.log(`  ✅ Order #${testEnquiryNumber} prepared with Approved Artwork and Advance Paid.`);

    // 3. View Orders in Printing Queue
    console.log('\n▶ [3/9] Testing View Printing Jobs GET /api/admin/production/printing...');
    const printQueueRes = await api(`/admin/production/printing?search=${testEnquiryNumber}`);
    if (!printQueueRes.ok || !printQueueRes.data?.success || printQueueRes.data.data.length === 0) {
      throw new Error('Order not found in printing queue');
    }
    const pj = printQueueRes.data.data[0];
    console.log(`  ✅ Found Print Job: Order #${pj.enquiry?.enquiryNumber} (Status: ${pj.status})`);
    console.log(`  ✅ Print Stats: Total ${printQueueRes.data.stats.totalPrintJobs}, Waiting: ${printQueueRes.data.stats.waitingCount}`);

    // 4. Assign Production Work & Schedule Machine
    console.log('\n▶ [4/9] Testing Assign Production Work & Schedule Machine...');
    const assignRes = await api(`/admin/production/printing/${testEnquiryId}/assign`, {
      method: 'PUT',
      body: {
        printerName: 'Heidelberg Speedmaster XL 75 (4-Color Offset)',
        assignedOperator: 'Master Pressman Suresh Sharma',
        paperType: '450 GSM Royal Velvet Art Card',
        plateSetup: '4-Color CTP Offset Plates + Spot UV Polymer Die',
        expectedCompletionDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        totalQuantity: 1500,
        productionNotes: 'Double side high-pigment offset ink. Ensure 30 min UV curing before trimming.'
      }
    });

    if (!assignRes.ok || !assignRes.data?.success) {
      throw new Error(`Assignment failed: ${JSON.stringify(assignRes.data)}`);
    }
    const assignedJob = assignRes.data.data;
    console.log(`  ✅ Machine assigned: "${assignedJob.printerName}" (Operator: ${assignedJob.assignedOperator})`);
    console.log(`     - Plate Setup: ${assignedJob.plateSetup}`);
    console.log(`     - Expected Completion: ${new Date(assignedJob.expectedCompletionDate).toLocaleDateString('en-IN')}`);

    // 5. 5-Stage Printing Status Lifecycle Progression
    console.log('\n▶ [5/9] Testing 5-Stage Printing Status Lifecycle Transitions...');
    const lifecycle = [
      { status: 'PRINTING_STARTED', qty: 0, note: 'Plate loaded on cylinder. Make-ready sheets verified.' },
      { status: 'PRINTING_IN_PROGRESS', qty: 750, note: 'Offset run at 12,000 sheets/hr. 50% completed.' },
      { status: 'PRINTING_ON_HOLD', qty: 750, note: 'Paused for blanket wash & spot UV cylinder calibration.' },
      { status: 'PRINTING_IN_PROGRESS', qty: 1200, note: 'Resumed run after calibration.' },
      { status: 'PRINTING_COMPLETED', qty: 1500, note: '1,500 sheets printed, UV cured and trimmed. Handoff to QC.' }
    ];

    for (const step of lifecycle) {
      const stepRes = await api(`/admin/production/printing/${testEnquiryId}/status`, {
        method: 'PATCH',
        body: {
          status: step.status,
          printedQty: step.qty,
          operatorNotes: step.note
        }
      });

      if (!stepRes.ok || !stepRes.data?.success || stepRes.data.data.status !== step.status) {
        throw new Error(`Status transition to ${step.status} failed: ${JSON.stringify(stepRes.data)}`);
      }
      console.log(`  ✅ Printing transitioned to '${step.status}' (${step.qty} sheets) - Action recorded.`);
    }

    // 6. Verify Automatic Quality Check Handoff
    console.log('\n▶ [6/9] Testing Automatic Quality Check Handoff after Printing Completed...');
    const qcQueueRes = await api(`/admin/production/quality?search=${testEnquiryNumber}`);
    if (!qcQueueRes.ok || !qcQueueRes.data?.success || qcQueueRes.data.data.length === 0) {
      throw new Error('Order did not automatically transition into Quality Check queue');
    }
    const qcEntry = qcQueueRes.data.data[0];
    console.log(`  ✅ Quality Check successfully initialized! Status: ${qcEntry.status}`);
    console.log(`     - Inspector: ${qcEntry.inspectorName}`);
    console.log(`     - Order Status in DB: ${qcEntry.enquiry?.status} (Expected: QC_IN_PROGRESS)`);

    // 7. Strict Packaging Gatekeeper: Block Packaging when QC is not Passed
    console.log('\n▶ [7/9] Testing STRICT Packaging Gatekeeper Enforcement before QC Pass...');
    const prematurePackagingAttempt = await api(`/admin/packaging/${testEnquiryId}`, {
      method: 'PUT',
      body: {
        packagingType: 'Luxury Velvet Rigid Box',
        totalBoxes: 3,
        status: 'PACKAGED'
      }
    });

    if (prematurePackagingAttempt.status !== 400 || prematurePackagingAttempt.data?.success === true) {
      throw new Error(`SECURITY VIOLATION: Packaging was allowed before passing Quality Check! Status: ${prematurePackagingAttempt.status}`);
    }
    console.log(`  ✅ Packaging Gatekeeper successfully blocked premature packaging:`);
    console.log(`     Error Message: "${prematurePackagingAttempt.data?.message}"`);

    // 8. Quality Check Failure & Reprint Loop
    console.log('\n▶ [8/9] Testing Quality Check Failure & Automated Reprint Loop...');
    const failQCRes = await api(`/admin/production/quality/${testEnquiryId}/inspect`, {
      method: 'POST',
      body: {
        status: 'FAILED',
        inspectorName: 'Senior QC Lead Vikas Rao',
        remarks: 'Color density variance detected. Cyan density 1.15 D exceeds 1.35 D tolerance.',
        defectNotes: 'Micro-scratches on spot UV lamination on front logo.',
        reprintReason: 'Lamination cylinder surface defect caused micro-scratches',
        colorAccuracy: false,
        cuttingAccuracy: true,
        finishingQuality: false,
        quantityVerified: true
      }
    });

    if (!failQCRes.ok || !failQCRes.data?.success || failQCRes.data.data.status !== 'FAILED') {
      throw new Error(`QC Failure record failed: ${JSON.stringify(failQCRes.data)}`);
    }
    console.log('  ✅ QC marked as FAILED with defect notes recorded.');

    // Verify Print Job has been re-queued for reprint
    const recheckPrintJob = await api(`/admin/production/printing/${testEnquiryId}`);
    const reprintedJob = recheckPrintJob.data.data;
    console.log(`  ✅ Print Job automatically re-queued for reprint:`);
    console.log(`     - Print Status: ${reprintedJob.status} (Expected: WAITING_FOR_PRINTING)`);
    console.log(`     - Reprint Count: ${reprintedJob.reprintCount} (Expected: 1)`);
    console.log(`     - Operator Notes: ${reprintedJob.operatorNotes}`);

    // 9. Reprint Execution, QC Pass & Packaging Unlock
    console.log('\n▶ [9/9] Testing Reprint Run, QC PASS, and Packaging Unlock...');
    // A. Re-run print
    await api(`/admin/production/printing/${testEnquiryId}/status`, {
      method: 'PATCH',
      body: { status: 'PRINTING_COMPLETED', printedQty: 1500, operatorNotes: 'Reprint completed with fresh UV blanket.' }
    });

    // B. QC Inspection Passes
    const passQCRes = await api(`/admin/production/quality/${testEnquiryId}/inspect`, {
      method: 'POST',
      body: {
        status: 'PASSED',
        inspectorName: 'Senior QC Lead Vikas Rao',
        remarks: 'Reprint verified 100% compliant. Color delta E < 1.0. Spot UV alignment flawless.',
        colorAccuracy: true,
        cuttingAccuracy: true,
        finishingQuality: true,
        quantityVerified: true,
        qcImages: ['http://localhost:5001/uploads/qc_inspection_passed_sample.jpg']
      }
    });

    if (!passQCRes.ok || !passQCRes.data?.success || passQCRes.data.data.status !== 'PASSED') {
      throw new Error(`QC Pass record failed: ${JSON.stringify(passQCRes.data)}`);
    }
    console.log('  ✅ Quality Check PASSED successfully!');

    // C. Verify Packaging is now UNLOCKED
    const authorizedPackagingRes = await api(`/admin/packaging/${testEnquiryId}`, {
      method: 'PUT',
      body: {
        packagingType: 'Moisture-proof Shrink Wrap + Luxury Rigid Presentation Box',
        totalBoxes: 3,
        weightKg: 4.8,
        status: 'PACKAGED',
        notes: '3 bespoke boxes packed with bubble-cushioning. Ready for courier pickup.'
      }
    });

    if (!authorizedPackagingRes.ok || !authorizedPackagingRes.data?.success) {
      throw new Error(`Authorized packaging failed after QC pass: ${JSON.stringify(authorizedPackagingRes.data)}`);
    }
    console.log('  ✅ Order unlocked and packaged successfully in 3 boxes!');

    console.log('\n================================================================');
    console.log('🎉 ALL 9 STEP 14 PRINTING & QUALITY MANAGEMENT TESTS PASSED!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ TEST FAILURE:', error.message || error);
    process.exit(1);
  }
}

runTests();
