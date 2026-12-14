/**
 * STEP 15 AUTOMATED VERIFICATION SUITE: PACKAGING AND COURIER MANAGEMENT
 * Tests:
 * 1. Admin login & JWT verification
 * 2. Setup order with Quality Check PASSED
 * 3. Packaging Queue inspection & Strict QC Gatekeeper
 * 4. Packaging lifecycle: Started (IN_PACKAGING), photos, notes
 * 5. Packaging completion (PACKAGED), box dimensions, weight, and READY_TO_DISPATCH transition
 * 6. Courier Management: View shipments, carrier selection, AWB tracking URL auto-generation
 * 7. Shipment booking & status lifecycle (READY_FOR_DISPATCH -> SHIPMENT_BOOKED -> SHIPPED -> IN_TRANSIT -> OUT_FOR_DELIVERY)
 * 8. Status History & Audit Timeline preservation in PostgreSQL
 * 9. Delivery Confirmation recording (actual delivery timestamp, recipient note)
 * 10. All 5 customer WhatsApp templates verification & Shiprocket adapter readiness
 */

const BASE_URL = 'http://localhost:5001/api';
const { shiprocketAdapter, SUPPORTED_COURIERS } = require('./backend/src/services/courierService');
const prisma = require('./backend/src/config/db');

let adminToken = '';
let testEnquiry = null;
let testCustomer = null;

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

async function runStep15Tests() {
  console.log('================================================================');
  console.log('📦 STEP 15: PACKAGING AND COURIER MANAGEMENT TEST SUITE');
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
    // [2/10] Create Production Order Ready for Packaging (QC PASSED)
    // ------------------------------------------------------------------------
    console.log('▶ [2/10] Setting up Order with QC PASSED...');
    const phone = `9825${Math.floor(100000 + Math.random() * 900000)}`;
    testCustomer = await prisma.customer.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: 'Rajesh Shah & Co.',
        email: 'rajesh.shah@niravtest.com',
        companyName: 'Shah Logistics & Exports',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380015',
        address: '402, Titanium City Centre, Anandnagar Road, Prahladnagar'
      }
    });

    const category = await prisma.category.findFirst({ where: { isActive: true } });
    if (!category) throw new Error('No category found in database');

    testEnquiry = await prisma.enquiry.create({
      data: {
        enquiryNumber: `PKG-${Date.now().toString().slice(-5)}`,
        customerId: testCustomer.id,
        status: 'QC_PASSED',
        designStatus: 'APPROVED',
        items: {
          create: {
            categoryId: category.id,
            serviceType: 'DESIGN_AND_PRINTING',
            quantity: 2500,
            formValues: { paper: '350 GSM Art Card', lamination: 'Velvet Matt + Foil' }
          }
        },
        qualityCheck: {
          create: {
            inspectorName: 'Chief Quality Inspector Ramesh',
            status: 'PASSED',
            remarks: 'Spotless offset print run. UV alignment 100% accurate.'
          }
        }
      },
      include: {
        customer: true,
        qualityCheck: true,
        items: true
      }
    });

    console.log(`  ✅ Prepared Order #${testEnquiry.enquiryNumber} (QC Status: ${testEnquiry.qualityCheck.status})\n`);

    // ------------------------------------------------------------------------
    // [3/10] Test Packaging Queue & QC Gatekeeper Enforcement
    // ------------------------------------------------------------------------
    console.log('▶ [3/10] Testing Packaging Orders Queue GET /admin/logistics/packaging...');
    const pkgQueueRes = await api('/admin/logistics/packaging?status=READY_FOR_PACKING');
    if (!pkgQueueRes.ok) throw new Error('Failed to fetch packaging queue');
    
    const foundInQueue = pkgQueueRes.data.data.find(e => e.id === testEnquiry.id);
    if (!foundInQueue) throw new Error(`Order #${testEnquiry.enquiryNumber} not found in packaging queue`);
    console.log(`  ✅ Order #${testEnquiry.enquiryNumber} visible in packaging queue.`);
    console.log(`  ✅ Packaging Stats: Ready for Packing: ${pkgQueueRes.data.stats?.readyForPacking}, Packaged: ${pkgQueueRes.data.stats?.packaged}`);

    // Verify QC Gatekeeper on unapproved order
    const unapprovedOrder = await prisma.enquiry.create({
      data: {
        enquiryNumber: `BLK-${Date.now().toString().slice(-4)}`,
        customerId: testCustomer.id,
        status: 'PRINTING_COMPLETED',
        items: {
          create: {
            categoryId: category.id,
            quantity: 500,
            formValues: {}
          }
        }
      }
    });

    const blockRes = await api(`/admin/logistics/packaging/${unapprovedOrder.id}/start`, {
      method: 'POST',
      body: {}
    });

    if (blockRes.status === 400 && blockRes.data.message.includes('Quality Check has been explicitly PASSED')) {
      console.log(`  ✅ QC Gatekeeper verified: Intercepted premature packaging attempt (HTTP 400)\n`);
    } else {
      throw new Error(`QC Gatekeeper FAILED: allowed packaging on unapproved order: status ${blockRes.status}`);
    }

    // ------------------------------------------------------------------------
    // [4/10] Test Packaging Started & Photo Upload
    // ------------------------------------------------------------------------
    console.log('▶ [4/10] Testing Packaging Started (IN_PACKAGING) & Consignment Photos...');
    const startPkgRes = await api(`/admin/logistics/packaging/${testEnquiry.id}/start`, {
      method: 'POST',
      body: { notes: 'Fragile label required on top of each box' }
    });

    if (!startPkgRes.ok || startPkgRes.data.data.status !== 'IN_PACKAGING') {
      throw new Error(`Failed to mark packaging started: ${startPkgRes.data.message}`);
    }
    console.log(`  ✅ Packaging marked as Started: Status: ${startPkgRes.data.data.status}`);

    // Upload box photos
    const samplePhotos = [
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600',
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600'
    ];
    const photoRes = await api(`/admin/logistics/packaging/${testEnquiry.id}/photos`, {
      method: 'POST',
      body: { photoUrls: samplePhotos }
    });

    if (!photoRes.ok || photoRes.data.data.packagingImages.length !== 2) {
      throw new Error('Failed to upload packaging photos');
    }
    console.log(`  ✅ Consignment photos recorded: ${photoRes.data.data.packagingImages.length} images saved.\n`);

    // ------------------------------------------------------------------------
    // [5/10] Test Packaging Completed & READY_TO_DISPATCH Transition
    // ------------------------------------------------------------------------
    console.log('▶ [5/10] Testing Packaging Completed & READY_TO_DISPATCH Transition...');
    const completePkgRes = await api(`/admin/logistics/packaging/${testEnquiry.id}/complete`, {
      method: 'POST',
      body: {
        packagingType: 'Heavy-Duty 5-Ply Shipping Carton',
        boxDimensions: '35x25x20 cm',
        weightKg: 4.85,
        totalBoxes: 2,
        packagingImages: samplePhotos,
        notes: 'Double bubble wrapped with corner protectors and moisture desiccant bags'
      }
    });

    if (!completePkgRes.ok) throw new Error(`Failed to complete packaging: ${completePkgRes.data.message}`);
    const pkgRecord = completePkgRes.data.data;
    if (pkgRecord.status !== 'PACKAGED' || pkgRecord.totalBoxes !== 2) {
      throw new Error(`Packaging status expected 'PACKAGED', got ${pkgRecord.status}`);
    }
    console.log(`  ✅ Packaging marked as Completed: ${pkgRecord.totalBoxes} Box(es), ${pkgRecord.weightKg} kg`);

    // Verify order status updated to READY_TO_DISPATCH in DB
    const dbOrder = await prisma.enquiry.findUnique({
      where: { id: testEnquiry.id },
      include: { packaging: true, courierDelivery: true }
    });
    if (dbOrder.status !== 'READY_TO_DISPATCH') {
      throw new Error(`Order status expected 'READY_TO_DISPATCH', got ${dbOrder.status}`);
    }
    console.log(`  ✅ Order #${dbOrder.enquiryNumber} status in DB: ${dbOrder.status}`);

    // Verify WhatsApp "Ready for Dispatch" message
    if (!completePkgRes.data.whatsapp?.message || !completePkgRes.data.whatsapp.message.includes('Ready for Dispatch')) {
      throw new Error('WhatsApp Ready for Dispatch message missing or invalid');
    }
    console.log(`  ✅ Generated WhatsApp "Ready for Dispatch" message: ${completePkgRes.data.whatsapp.url.slice(0, 45)}...\n`);

    // ------------------------------------------------------------------------
    // [6/10] Test Courier Management View & Carrier Selection
    // ------------------------------------------------------------------------
    console.log('▶ [6/10] Testing Courier Shipments GET /admin/logistics/courier...');
    const courierListRes = await api('/admin/logistics/courier?status=READY_FOR_DISPATCH');
    if (!courierListRes.ok) throw new Error('Failed to fetch courier shipments');
    
    const courierEntry = courierListRes.data.data.find(s => s.enquiryId === testEnquiry.id);
    if (!courierEntry) throw new Error('Courier delivery record was not initialized after packaging');
    console.log(`  ✅ Found Courier Consignment for #${testEnquiry.enquiryNumber}`);
    console.log(`  ✅ Supported Carriers in System: ${SUPPORTED_COURIERS.map(c => c.name).join(', ')}\n`);

    // ------------------------------------------------------------------------
    // [7/10] Test Shipment Booking & AWB Tracking URL Auto-Generation
    // ------------------------------------------------------------------------
    console.log('▶ [7/10] Testing Shipment Booking & AWB Auto-Tracking Link...');
    const awbCode = `BD${Date.now().toString().slice(-8)}`;
    const bookRes = await api(`/admin/logistics/courier/${testEnquiry.id}/book`, {
      method: 'POST',
      body: {
        courierPartner: 'Blue Dart',
        trackingNumber: awbCode,
        dispatchedAt: new Date().toISOString(),
        estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        recipientAddress: testCustomer.address
      }
    });

    if (!bookRes.ok) throw new Error(`Failed to book shipment: ${bookRes.data.message}`);
    const bookedShipment = bookRes.data.data;
    if (bookedShipment.status !== 'SHIPMENT_BOOKED' || bookedShipment.trackingNumber !== awbCode) {
      throw new Error('Shipment booking data mismatch');
    }
    if (!bookedShipment.trackingUrl || !bookedShipment.trackingUrl.includes('bluedart.com')) {
      throw new Error(`Carrier tracking link was not auto-generated properly: ${bookedShipment.trackingUrl}`);
    }
    console.log(`  ✅ Shipment Booked with Blue Dart: AWB ${bookedShipment.trackingNumber}`);
    console.log(`  ✅ Auto-generated Tracking Link: ${bookedShipment.trackingUrl}\n`);

    // ------------------------------------------------------------------------
    // [8/10] Test 8-Stage Courier Lifecycle Status Transitions & History
    // ------------------------------------------------------------------------
    console.log('▶ [8/10] Testing Shipment Status Transitions & Audit History...');
    const statusesToTest = [
      { status: 'SHIPPED', note: 'Handed over to Blue Dart dispatch vehicle' },
      { status: 'IN_TRANSIT', note: 'Arrived at Ahmedabad Hub' },
      { status: 'OUT_FOR_DELIVERY', note: 'Delivery courier out for doorstep delivery' }
    ];

    for (const step of statusesToTest) {
      const statusRes = await api(`/admin/logistics/courier/${testEnquiry.id}/status`, {
        method: 'PATCH',
        body: {
          status: step.status,
          note: step.note
        }
      });

      if (!statusRes.ok || statusRes.data.data.status !== step.status) {
        throw new Error(`Failed to update status to ${step.status}: ${statusRes.data.message}`);
      }
      console.log(`  ✅ Transitioned to '${step.status}' - ${step.note}`);
    }

    // Verify history entries in database
    const dbCourier = await prisma.courierDelivery.findUnique({
      where: { enquiryId: testEnquiry.id }
    });
    const history = Array.isArray(dbCourier.statusHistory) ? dbCourier.statusHistory : [];
    if (history.length < 4) {
      throw new Error(`Expected at least 4 status history events, found ${history.length}`);
    }
    console.log(`  ✅ Status History preserved: ${history.length} audit checkpoints recorded.\n`);

    // ------------------------------------------------------------------------
    // [9/10] Test Delivery Confirmation Recording
    // ------------------------------------------------------------------------
    console.log('▶ [9/10] Testing Delivery Confirmation Recording...');
    const deliveryRes = await api(`/admin/logistics/courier/${testEnquiry.id}/confirm-delivery`, {
      method: 'POST',
      body: {
        actualDelivery: new Date().toISOString(),
        recipientNote: 'Received by Mr. Rajesh Shah in person. Signed consignment note.'
      }
    });

    if (!deliveryRes.ok || deliveryRes.data.data.status !== 'DELIVERED') {
      throw new Error(`Failed to confirm delivery: ${deliveryRes.data.message}`);
    }
    console.log(`  ✅ Order confirmed as DELIVERED: Status ${deliveryRes.data.data.status}`);

    const finalOrder = await prisma.enquiry.findUnique({ where: { id: testEnquiry.id } });
    if (finalOrder.status !== 'DELIVERED') {
      throw new Error(`Enquiry final status expected 'DELIVERED', got ${finalOrder.status}`);
    }
    console.log(`  ✅ Order #${finalOrder.enquiryNumber} status in DB: ${finalOrder.status}\n`);

    // ------------------------------------------------------------------------
    // [10/10] Test 5 Customer WhatsApp Templates & Shiprocket Readiness
    // ------------------------------------------------------------------------
    console.log('▶ [10/10] Testing All 5 WhatsApp Notification Templates & Shiprocket Adapter...');
    const templates = [
      'READY_FOR_DISPATCH',
      'SHIPPED',
      'TRACKING_UPDATE',
      'DELIVERY_UPDATE',
      'ORDER_DELIVERED'
    ];

    for (const tpl of templates) {
      const tplRes = await api(`/admin/logistics/courier/${testEnquiry.id}/whatsapp/${tpl}`);
      if (!tplRes.ok || !tplRes.data.data?.url) {
        throw new Error(`Failed to generate WhatsApp template '${tpl}'`);
      }
      if (!tplRes.data.data.url.startsWith('https://wa.me/')) {
        throw new Error(`Invalid wa.me deep link for template '${tpl}'`);
      }
      console.log(`  ✅ Template '${tpl}': Verified. Preview: ${tplRes.data.data.message.split('\n')[2] || tplRes.data.data.message.slice(0, 40)}`);
    }

    // Verify Shiprocket adapter readiness
    console.log(`  ✅ Checking Shiprocket API adapter architecture readiness...`);
    const isConfigured = shiprocketAdapter.isConfigured();
    const authResult = await shiprocketAdapter.authenticate();
    console.log(`  ✅ Shiprocket Adapter: Configured=${isConfigured}, Status: "${authResult.message}"`);

    console.log('\n================================================================');
    console.log('🎉 ALL 10 STEP 15 PACKAGING & COURIER MANAGEMENT TESTS PASSED!');
    console.log('================================================================\n');

  } catch (error) {
    console.error('\n❌ STEP 15 TEST FAILED:');
    console.error(error.message);
    process.exit(1);
  }
}

runStep15Tests();
