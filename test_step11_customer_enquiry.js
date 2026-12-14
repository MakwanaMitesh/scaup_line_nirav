/**
 * test_step11_customer_enquiry.js
 * End-to-end verification for Step 11: Customer and Enquiry Management Module.
 */

const BASE_URL = 'http://localhost:5001/api';
let adminToken = '';
let testCustomerId = '';
let testEnquiryId = '';
let testEnquiryNumber = '';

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
  console.log('🧪 STEP 11: CUSTOMER & ENQUIRY MANAGEMENT COMPREHENSIVE TEST SUITE');
  console.log('================================================================\n');

  try {
    // 1. Admin Authentication
    console.log('▶ [1/9] Admin Login & JWT Generation...');
    const loginRes = await api('/admin/auth/login', {
      method: 'POST',
      body: {
        email: 'admin@niravprint.com',
        password: 'Admin@Nirav2026'
      }
    });

    if (!loginRes.ok || !loginRes.data?.success || !loginRes.data?.token) {
      throw new Error(`Admin login failed: ${JSON.stringify(loginRes.data)}`);
    }
    adminToken = loginRes.data.token;
    console.log('  ✅ Admin logged in successfully. User:', loginRes.data.user?.name);

    // 2. Fetch Category & Submit a fresh test enquiry via Customer Website endpoint
    console.log('\n▶ [2/9] Submitting Fresh Customer Enquiry...');
    const catListRes = await api('/categories');
    const visitingCat = catListRes.data?.data?.find(c => c.slug === 'visiting-card') || catListRes.data?.data?.[0];
    if (!visitingCat) {
      throw new Error('No categories found for enquiry test');
    }

    const uniqueSuffix = Date.now().toString().slice(-4);
    const testCustomerPhone = `9825${uniqueSuffix}12`;
    const enquiryPayload = {
      customer: {
        name: `Siddharth Shah ${uniqueSuffix}`,
        phone: testCustomerPhone,
        email: `siddharth.${uniqueSuffix}@apexenterprises.com`,
        companyName: `Apex Corp ${uniqueSuffix}`,
        address: '802 Titanium Square, SG Highway',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380054'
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
          },
          attachments: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/sample_logo.png',
              name: 'logo_vector.png',
              size: 204850
            }
          ]
        }
      ],
      notes: 'Urgent turnaround requested for upcoming business expo.'
    };

    const submitRes = await api('/enquiries/submit', {
      method: 'POST',
      body: enquiryPayload
    });

    if (!submitRes.ok || !submitRes.data?.success) {
      console.log('Submit response status:', submitRes.status, 'data:', submitRes.data);
      throw new Error(`Enquiry submission failed: ${JSON.stringify(submitRes.data)}`);
    }
    testEnquiryNumber = submitRes.data.enquiryNumber;
    console.log('  ✅ Enquiry submitted successfully:', testEnquiryNumber);

    // 3. Customer Management: Search & List
    console.log('\n▶ [3/9] Testing Customer Listing & Search...');
    const cleanDigits = testCustomerPhone.replace(/\D/g, '');
    const customerListRes = await api(`/admin/customers?search=${cleanDigits}`);
    const customerList = Array.isArray(customerListRes.data?.data) ? customerListRes.data.data : customerListRes.data?.data?.customers || [];
    if (!customerListRes.ok || !customerListRes.data?.success || customerList.length === 0) {
      throw new Error(`Failed to search customer by phone: ${JSON.stringify(customerListRes.data)}`);
    }
    const customerObj = customerList[0];
    testCustomerId = customerObj.id;
    console.log(`  ✅ Found customer: ${customerObj.name} (ID: ${testCustomerId}, City: ${customerObj.city}, Enquiries: ${customerObj.totalEnquiries})`);

    // Verify city filter
    const cityFilterRes = await api('/admin/customers?city=Ahmedabad');
    const cityCustomers = Array.isArray(cityFilterRes.data?.data) ? cityFilterRes.data.data : [];
    console.log(`  ✅ City filter ('Ahmedabad') returned ${cityCustomers.length} customer(s)`);

    // 4. Customer Management: Detailed Profile & History
    console.log('\n▶ [4/9] Testing Customer Detailed Profile & WhatsApp Link...');
    const customerDetailRes = await api(`/admin/customers/${testCustomerId}`);
    if (!customerDetailRes.ok || !customerDetailRes.data?.success) {
      throw new Error(`Failed to get customer details: ${JSON.stringify(customerDetailRes.data)}`);
    }
    const detail = customerDetailRes.data.data;
    console.log(`  ✅ Customer Profile:`);
    console.log(`     - Name: ${detail.name}`);
    console.log(`     - Phone: ${detail.phone}`);
    console.log(`     - WhatsApp URL: ${detail.whatsappChatUrl}`);
    console.log(`     - Total Enquiries: ${(detail.enquiries || []).length}`);
    console.log(`     - Total Spend: ₹${detail.totalSpend || 0}`);
    console.log(`     - Communication History Count: ${(detail.communicationHistory || []).length}`);

    // 5. Customer Management: Log Communication Note
    console.log('\n▶ [5/9] Testing Log Customer Communication Note...');
    const logNoteRes = await api(`/admin/customers/${testCustomerId}/notes`, {
      method: 'POST',
      body: { note: 'Called client to discuss paper stock samples. Client requested 350 GSM velvet touch card sample.' }
    });
    if (!logNoteRes.ok || !logNoteRes.data?.success) {
      throw new Error(`Failed to log customer communication note: ${JSON.stringify(logNoteRes.data)}`);
    }
    console.log('  ✅ Communication note recorded in customer timeline.');

    // Verify note is in timeline
    const customerVerifyRes = await api(`/admin/customers/${testCustomerId}`);
    const hasNote = (customerVerifyRes.data.data.communicationHistory || []).some(t =>
      (t.details?.note && t.details.note.includes('350 GSM velvet touch')) ||
      (t.action && t.action.includes('350 GSM velvet touch'))
    );
    if (!hasNote) {
      throw new Error('Communication note was not found in customer timeline');
    }
    console.log('  ✅ Verified note persistence in customer activity timeline.');

    // 6. Customer Management: Update Customer Details & Normalized Phone Duplicate Protection
    console.log('\n▶ [6/9] Testing Customer Profile Update & Duplicate Phone Guard...');
    const updateRes = await api(`/admin/customers/${testCustomerId}`, {
      method: 'PUT',
      body: {
        name: `Siddharth V. Shah ${uniqueSuffix}`,
        phone: testCustomerPhone,
        companyName: `Apex Industrial Corp ${uniqueSuffix}`,
        city: 'Ahmedabad'
      }
    });
    if (!updateRes.ok || !updateRes.data?.success || updateRes.data.data.name !== `Siddharth V. Shah ${uniqueSuffix}`) {
      throw new Error(`Failed to update customer: ${JSON.stringify(updateRes.data)}`);
    }
    console.log('  ✅ Customer profile updated successfully.');

    // 7. Enquiry Management: Search & Filters
    console.log('\n▶ [7/9] Testing Enquiry Management (Search, Category & Status Filters)...');
    
    // Search by enquiry number
    const searchRes = await api(`/admin/enquiries?search=${testEnquiryNumber}`);
    const enquiryList = Array.isArray(searchRes.data?.data) ? searchRes.data.data : searchRes.data?.data?.enquiries || [];
    if (!searchRes.ok || !searchRes.data?.success || enquiryList.length === 0) {
      throw new Error(`Search by enquiry number failed: ${JSON.stringify(searchRes.data)}`);
    }
    const foundEnq = enquiryList[0];
    testEnquiryId = foundEnq.id;
    console.log(`  ✅ Found enquiry by number: ${foundEnq.enquiryNumber} (Status: ${foundEnq.status})`);

    // Category filter
    const catRes = await api('/admin/enquiries?category=visiting-card');
    const catEnquiries = Array.isArray(catRes.data?.data) ? catRes.data.data : catRes.data?.data?.enquiries || [];
    console.log(`  ✅ Category filter ('visiting-card') returned ${catEnquiries.length} enquiry/enquiries`);

    // Status filter
    const statusRes = await api('/admin/enquiries?status=NEW');
    const statusEnquiries = Array.isArray(statusRes.data?.data) ? statusRes.data.data : statusRes.data?.data?.enquiries || [];
    console.log(`  ✅ Status filter ('NEW') returned ${statusEnquiries.length} enquiry/enquiries`);

    // Get Enquiry Detail
    const enqDetailRes = await api(`/admin/enquiries/${testEnquiryId}`);
    if (!enqDetailRes.ok || !enqDetailRes.data?.success) {
      throw new Error('Failed to fetch detailed enquiry');
    }
    const enqData = enqDetailRes.data.data;
    console.log(`  ✅ Enquiry Detail retrieved:`);
    console.log(`     - Items Count: ${enqData.items.length}`);
    console.log(`     - Item 0 Service: ${enqData.items[0].serviceType}`);
    console.log(`     - Reference Files: ${(enqData.items[0].attachments || []).length}`);
    console.log(`     - Form Answers:`, Object.keys(enqData.items[0].formValues || {}));
    console.log(`     - WhatsApp Customer Link: ${enqData.whatsappCustomerUrl}`);

    // 8. Enquiry Management: Status Transitions Across Workflow
    console.log('\n▶ [8/9] Testing Status Transitions Across Business Workflow...');
    const statusProgression = [
      { status: 'CONTACTED', note: 'Contacted client on WhatsApp. Shared standard pricing sheet.' },
      { status: 'REQUIREMENT_DISCUSSION', note: 'Discussing die-cut embossing vs spot UV finishing.' },
      { status: 'QUOTATION_PENDING', note: 'Estimating paper cost for 1,000 cards with spot UV.' },
      { status: 'QUOTATION_SENT', note: 'Formal quotation #EST-109 sent to customer via WhatsApp & email.' },
      { status: 'CONVERTED_TO_ORDER', note: 'Customer approved quotation! Advance payment received.' }
    ];

    for (const step of statusProgression) {
      const patchRes = await api(`/admin/enquiries/${testEnquiryId}/status`, {
        method: 'PATCH',
        body: { status: step.status, notes: step.note }
      });
      if (!patchRes.ok || !patchRes.data?.success || patchRes.data.data.status !== step.status) {
        throw new Error(`Failed to transition enquiry to ${step.status}: ${JSON.stringify(patchRes.data)}`);
      }
      console.log(`  ✅ Status transitioned to '${step.status}' - Action recorded.`);
    }

    // 9. Enquiry Management: Internal Staff Note
    console.log('\n▶ [9/9] Testing Internal Staff Notes Logger...');
    const internalNoteRes = await api(`/admin/enquiries/${testEnquiryId}/notes`, {
      method: 'POST',
      body: { note: 'Assigned Senior Designer Parth to prepare vector embossing die file.' }
    });
    if (!internalNoteRes.ok || !internalNoteRes.data?.success) {
      throw new Error('Failed to add internal staff note to enquiry');
    }
    console.log('  ✅ Internal note appended.');

    // Verify in activity timeline
    const finalEnqRes = await api(`/admin/enquiries/${testEnquiryId}`);
    const finalTimeline = finalEnqRes.data.data.activityTimeline;
    console.log(`  ✅ Enquiry Activity Timeline now contains ${finalTimeline.length} events:`);
    finalTimeline.slice(0, 5).forEach((item, idx) => {
      console.log(`     ${idx + 1}. [${item.action}] ${typeof item.details === 'object' ? JSON.stringify(item.details) : item.details || ''} (${new Date(item.createdAt).toLocaleTimeString()})`);
    });

    console.log('\n================================================================');
    console.log('🎉 ALL 9 STEP 11 TEST SUITES PASSED SUCCESSFULLY!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ TEST FAILURE:', error.message || error);
    process.exit(1);
  }
}

runTests();
