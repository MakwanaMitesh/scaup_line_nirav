const { PrismaClient } = require('./backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function runStep09Verification() {
  console.log('====================================================');
  console.log('🚀 STEP 09 VERIFICATION: COMPLETE CUSTOMER ENQUIRY SYSTEM');
  console.log('====================================================\n');

  // 1. Fetch Categories for Multi-Service Basket
  console.log('1. Fetching Target Categories for Multi-Service Journey...');
  const [visitingCat, weddingCat, bannerCat] = await Promise.all([
    prisma.category.findUnique({ where: { slug: 'visiting-card' } }),
    prisma.category.findUnique({ where: { slug: 'wedding-card' } }),
    prisma.category.findUnique({ where: { slug: 'banner-hoarding' } })
  ]);

  if (!visitingCat || !weddingCat || !bannerCat) {
    throw new Error('Required categories not found in database');
  }
  console.log(`✅ Loaded categories: ${visitingCat.name}, ${weddingCat.name}, ${bannerCat.name}\n`);

  // 2. Prepare Multi-Service Enquiry Payload with different Service Types
  console.log('2. Constructing Complete Multi-Service Enquiry Payload...');
  const customerPhone = '9820556677';
  const enquiryPayload = {
    customer: {
      name: 'Pooja Singhania',
      phone: customerPhone,
      email: 'pooja.s@singhaniagroup.com',
      companyName: 'Singhania Luxury Events',
      address: 'Penthouse 14B, Skyview Towers, Worli Sea Face',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400018'
    },
    items: [
      {
        categoryId: visitingCat.id,
        serviceType: 'Design + Printing',
        quantity: 500,
        formValues: {
          card_type: 'Luxury Premium Card',
          card_size: 'Standard (3.5 x 2.0 inches)',
          paper_quality: '450 GSM Velvet Soft Touch',
          printing_side: 'Double Side (Front & Back)',
          quantity: '500 Cards',
          finishing: ['Velvet Touch', 'Gold Foil Stamping']
        },
        specifications: 'Hot foil stamped logo on front side',
        attachments: ['/uploads/sample-logo.png']
      },
      {
        categoryId: weddingCat.id,
        serviceType: 'Only Designing',
        quantity: 250,
        formValues: {
          card_style: 'Royal Box Invitation',
          languages: ['English', 'Hindi'],
          quantity: '250 Sets',
          inserts_count: '3 Inserts (Mehendi, Sangeet, Reception)',
          paper_type: 'Imported Metallic Paper',
          finishing: ['Gold Foil Shloka Lettering', 'Wax Seal Stamp & Thread'],
          event_date: '2026-12-15'
        },
        specifications: 'Need editable AI vector files with outlined fonts'
      },
      {
        categoryId: bannerCat.id,
        serviceType: 'Only Printing',
        quantity: 2,
        formValues: {
          banner_width: 12,
          banner_height: 6,
          material: 'Star Flex Heavy Duty (320 GSM)',
          quantity: 2,
          finishing: ['Eyelets / Metal Rings every 2ft', 'Reinforced Hemmed Edges']
        },
        specifications: 'Artwork already print-ready CMYK 300 DPI',
        attachments: ['/uploads/stage-backdrop.pdf']
      }
    ],
    notes: 'Please pack in waterproof courier carton. Delivery needed by Friday.'
  };

  // 3. Submit Enquiry via Public API (No Account / No Password)
  console.log('3. Submitting Enquiry to POST /api/enquiries/submit...');
  const initialEnquiryCount = await prisma.enquiry.count();
  const submitRes = await fetch('http://localhost:5001/api/enquiries/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiryPayload)
  }).then(r => r.json());

  if (!submitRes.success) {
    throw new Error('Enquiry submission failed: ' + submitRes.message);
  }
  const enquiryNumber = submitRes.enquiryNumber;
  console.log(`✅ Enquiry Created! Reference Number: ${enquiryNumber}`);
  console.log(`✅ WhatsApp Link Generated: ${submitRes.whatsappUrl.slice(0, 70)}...`);
  console.log('\n--- WhatsApp Message Preview ---');
  console.log(submitRes.whatsappMessage);
  console.log('--------------------------------\n');

  // 4. Verify PostgreSQL Database Records
  console.log('4. Verifying PostgreSQL Database Persistence...');
  const dbEnquiry = await prisma.enquiry.findUnique({
    where: { enquiryNumber },
    include: {
      customer: true,
      items: { include: { category: true } },
      activityTimeline: true
    }
  });

  if (!dbEnquiry) throw new Error('Enquiry record not found in PostgreSQL!');
  console.log(`✅ Enquiry Record verified (ID: ${dbEnquiry.id}, Status: ${dbEnquiry.status})`);

  // Verify Customer details
  const dbCustomer = dbEnquiry.customer;
  if (dbCustomer.phone !== customerPhone || dbCustomer.name !== 'Pooja Singhania') {
    throw new Error('Customer information mismatch in DB!');
  }
  console.log(`✅ Customer details stored: ${dbCustomer.name}, ${dbCustomer.phone}, ${dbCustomer.city}, PIN: ${dbCustomer.pincode}`);

  // Verify 3 distinct items with specific service types
  if (dbEnquiry.items.length !== 3) {
    throw new Error(`Expected 3 items, found ${dbEnquiry.items.length}`);
  }

  const vItem = dbEnquiry.items.find(i => i.categoryId === visitingCat.id);
  const wItem = dbEnquiry.items.find(i => i.categoryId === weddingCat.id);
  const bItem = dbEnquiry.items.find(i => i.categoryId === bannerCat.id);

  console.log(`✅ Item 1: ${vItem.category.name} -> ServiceType: ${vItem.serviceType} (Expected: DESIGN_AND_PRINTING)`);
  console.log(`✅ Item 2: ${wItem.category.name} -> ServiceType: ${wItem.serviceType} (Expected: ONLY_DESIGNING)`);
  console.log(`✅ Item 3: ${bItem.category.name} -> ServiceType: ${bItem.serviceType} (Expected: ONLY_PRINTING)`);

  if (vItem.serviceType !== 'DESIGN_AND_PRINTING' || wItem.serviceType !== 'ONLY_DESIGNING' || bItem.serviceType !== 'ONLY_PRINTING') {
    throw new Error('ServiceType enum mismatch in database!');
  }

  // Verify Answers Snapshot
  if (!vItem.formValues._answersSnapshot || vItem.formValues._answersSnapshot.length === 0) {
    throw new Error('Dynamic form answer snapshot missing on item 1!');
  }
  console.log(`✅ Dynamic form answers snapshot verified on item 1 (${vItem.formValues._answersSnapshot.length} answers saved)`);

  // Verify Timeline
  if (!dbEnquiry.activityTimeline || dbEnquiry.activityTimeline.length === 0) {
    throw new Error('Activity timeline event not created!');
  }
  console.log(`✅ Activity timeline recorded: "${dbEnquiry.activityTimeline[0].action}"`);

  // 5. Test Duplicate Prevention
  console.log('\n5. Testing Duplicate Submission Prevention within 45s window...');
  const duplicateRes = await fetch('http://localhost:5001/api/enquiries/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiryPayload)
  }).then(r => r.json());

  const postDuplicateCount = await prisma.enquiry.count();
  if (postDuplicateCount !== initialEnquiryCount + 1) {
    throw new Error('Duplicate prevention failed: extra row was inserted!');
  }
  if (!duplicateRes.duplicatePrevented) {
    throw new Error('Expected duplicatePrevented flag in response!');
  }
  console.log(`✅ Duplicate submission successfully intercepted and returned existing Enquiry ${duplicateRes.enquiryNumber}`);

  // 6. Test Public Enquiry Tracking & Confirmation Endpoint
  console.log(`\n6. Testing Public Confirmation Endpoint GET /api/enquiries/track/${enquiryNumber}...`);
  const trackRes = await fetch(`http://localhost:5001/api/enquiries/track/${enquiryNumber}`).then(r => r.json());
  if (!trackRes.success || !trackRes.data) {
    throw new Error('Public tracking endpoint failed: ' + JSON.stringify(trackRes));
  }
  console.log(`✅ Confirmation Endpoint verified: Found Enquiry #${trackRes.data.enquiryNumber} with ${trackRes.data.items.length} items`);
  console.log(`✅ Customer can view complete confirmation without login!`);

  console.log('\n🎉 ALL STEP 09 VERIFICATION CHECKS PASSED!\n');
  await prisma.$disconnect();
}

runStep09Verification().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
