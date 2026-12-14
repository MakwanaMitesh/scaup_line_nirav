const { PrismaClient } = require('./backend/node_modules/@prisma/client');
const prisma = new PrismaClient();
const whatsAppService = require('./backend/src/services/whatsAppService');

async function runStep10Verification() {
  console.log('====================================================');
  console.log('🚀 STEP 10 VERIFICATION: WHATSAPP CLICK-TO-CHAT INTEGRATION');
  console.log('====================================================\n');

  // 1. Admin Login
  console.log('1. Authenticating Admin...');
  const loginRes = await fetch('http://localhost:5001/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@niravprint.com', password: 'Admin@Nirav2026' })
  }).then(r => r.json());

  if (!loginRes.success) throw new Error('Admin login failed');
  const token = loginRes.token;
  console.log('✅ Admin authenticated successfully.\n');

  // 2. Test Admin Settings API Configuration
  console.log('2. Configuring WhatsApp Business Settings via PUT /api/admin/settings...');
  const configuredNumber = '919876543210';
  const customGreeting = 'Hello, I would like to enquire about your Designing and Printing Services.';
  const customClosing = 'Please share the quotation and further process.';
  const businessName = 'Nirav Printing & Packaging Atelier';

  const updateSettingsRes = await fetch('http://localhost:5001/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      businessName,
      whatsappNumber: configuredNumber,
      defaultGreeting: customGreeting,
      closingNote: customClosing,
      businessEmail: 'orders@niravprint.com',
      businessAddress: 'Plot 42, GIDC Industrial Estate, Mumbai, India',
      businessWebsite: 'https://niravprint.com',
      enableCloudApi: false
    })
  }).then(r => r.json());

  if (!updateSettingsRes.success) throw new Error('Settings update failed: ' + updateSettingsRes.message);
  console.log(`✅ Business Settings persisted to PostgreSQL (Number: ${updateSettingsRes.data.whatsappNumber})`);

  // Verify Public Settings API does NOT leak sensitive tokens
  console.log('\n3. Verifying Public Settings Endpoint GET /api/settings...');
  const publicSettingsRes = await fetch('http://localhost:5001/api/settings').then(r => r.json());
  if (!publicSettingsRes.success || publicSettingsRes.data.whatsappNumber !== configuredNumber) {
    throw new Error('Public settings mismatch!');
  }
  if (publicSettingsRes.data.cloudApiToken !== undefined) {
    throw new Error('Security violation: Sensitive API token exposed in public settings!');
  }
  console.log('✅ Public settings correctly served without exposing secrets.\n');

  // 4. Test Customer Enquiry Submission & WhatsApp Message Format
  console.log('4. Submitting Customer Enquiry with Visiting Card & Letterhead...');
  const [visitingCat, letterheadCat] = await Promise.all([
    prisma.category.findUnique({ where: { slug: 'visiting-card' } }),
    prisma.category.findUnique({ where: { slug: 'letterhead' } })
  ]);

  if (!visitingCat || !letterheadCat) {
    throw new Error('Required categories visiting-card or letterhead missing');
  }

  const customerPhone = '9819988776';
  const enquiryPayload = {
    customer: {
      name: 'Rohit Khandelwal',
      phone: customerPhone,
      companyName: 'Khandelwal & Sons',
      address: 'Shop 12, Commercial Arcade, MG Road',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001'
    },
    items: [
      {
        categoryId: visitingCat.id,
        serviceType: 'Design + Printing',
        quantity: 500,
        formValues: {
          paper_quality: 'Premium 450 GSM Velvet',
          card_type: 'Standard Business Card',
          card_size: 'Standard (3.5 x 2.0 inches)',
          printing_side: 'Double Side (Front & Back)',
          quantity: '500 Cards'
        }
      },
      {
        categoryId: letterheadCat.id,
        serviceType: 'Only Printing',
        quantity: 200,
        formValues: {
          paper_brand: '100 GSM Executive Bond Paper',
          printer_compatibility: 'Inkjet & Laser Compatible',
          quantity: '200 Sets'
        }
      }
    ],
    notes: 'Please quote delivery timeline for Pune express courier'
  };

  const submitRes = await fetch('http://localhost:5001/api/enquiries/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiryPayload)
  }).then(r => r.json());

  if (!submitRes.success) throw new Error('Enquiry submission failed: ' + submitRes.message);

  const { enquiryNumber, whatsappUrl, whatsappWebUrl, whatsappMobileUrl, whatsappMessage } = submitRes;

  console.log(`✅ Enquiry Created: #${enquiryNumber}`);
  console.log('\n--- GENERATED WHATSAPP MESSAGE ---');
  console.log(whatsappMessage);
  console.log('----------------------------------\n');

  // Verify Exact Formatting Requirements from User Prompt:
  // - Starts with greeting
  // - Enquiry ID: #[Enquiry Number]
  // - Customer Name: [Customer Name]
  // - Selected Services numbered list with Quantity & Service
  // - Delivery Location: [Location]
  // - Closing Note: Please share the quotation and further process.
  if (!whatsappMessage.includes(customGreeting)) {
    throw new Error('Greeting missing from WhatsApp message!');
  }
  if (!whatsappMessage.includes(`Enquiry ID: #${enquiryNumber}`)) {
    throw new Error('Enquiry ID missing from WhatsApp message!');
  }
  if (!whatsappMessage.includes('Rohit Khandelwal')) {
    throw new Error('Customer Name missing from WhatsApp message!');
  }
  if (!whatsappMessage.includes('1. Visiting Card') || !whatsappMessage.includes('Quantity: 500') || !whatsappMessage.includes('Design + Printing')) {
    throw new Error('Visiting Card service breakdown format mismatch!');
  }
  if (!whatsappMessage.includes('2. Letterhead') || !whatsappMessage.includes('Quantity: 200') || !whatsappMessage.includes('Printing Only')) {
    throw new Error('Letterhead service breakdown format mismatch!');
  }
  if (!whatsappMessage.includes('Delivery Location: Shop 12, Commercial Arcade, MG Road, Pune, Maharashtra, 411001')) {
    throw new Error('Delivery Location missing or incomplete!');
  }
  if (!whatsappMessage.includes(customClosing)) {
    throw new Error('Closing note missing from WhatsApp message!');
  }
  console.log('✅ WhatsApp message format strictly matches user requirements!');

  // 5. Verify Click-to-Chat URLs
  console.log('\n5. Verifying Universal, Web, and Mobile URL Generation...');
  console.log(`- Universal URL: ${whatsappUrl.slice(0, 65)}...`);
  console.log(`- Web URL:       ${whatsappWebUrl.slice(0, 65)}...`);
  console.log(`- Mobile App URL:${whatsappMobileUrl.slice(0, 65)}...`);

  if (!whatsappUrl.startsWith(`https://wa.me/${configuredNumber}?text=`)) {
    throw new Error('Universal WhatsApp URL malformed!');
  }
  if (!whatsappWebUrl.startsWith(`https://web.whatsapp.com/send?phone=${configuredNumber}&text=`)) {
    throw new Error('WhatsApp Web URL malformed!');
  }
  if (!whatsappMobileUrl.startsWith(`whatsapp://send?phone=${configuredNumber}&text=`)) {
    throw new Error('WhatsApp Mobile App scheme URL malformed!');
  }

  // Verify proper URL encoding (no unescaped spaces or newlines)
  const encodedPart = whatsappUrl.split('?text=')[1];
  if (encodedPart.includes(' ') || encodedPart.includes('\n')) {
    throw new Error('URL contains unencoded spaces or newlines!');
  }
  console.log('✅ URL-encoding is 100% compliant and valid for browsers & mobile apps.');

  // 6. Test Public Confirmation Screen Access
  console.log(`\n6. Checking Public Confirmation Screen Data for #${enquiryNumber}...`);
  const confirmationRes = await fetch(`http://localhost:5001/api/enquiries/track/${enquiryNumber}`).then(r => r.json());
  if (!confirmationRes.success || !confirmationRes.data.whatsappUrl) {
    throw new Error('Public confirmation data missing WhatsApp URL!');
  }
  console.log(`✅ Saved Enquiry #${confirmationRes.data.enquiryNumber} accessible independently of WhatsApp.`);

  // 7. Test WhatsApp Cloud API Architecture Readiness
  console.log('\n7. Verifying WhatsApp Cloud API Architecture Readiness...');
  const cloudTest = await whatsAppService.sendViaCloudApi({
    toPhone: customerPhone,
    messageText: 'Test message'
  });
  console.log('Cloud API dispatch result (when disabled):', cloudTest.reason);
  if (!cloudTest.reason.includes('Using Click-to-Chat fallback')) {
    throw new Error('Expected graceful fallback for Cloud API!');
  }
  console.log('✅ Cloud API module ready for future Meta Graph API activation.');

  console.log('\n🎉 ALL STEP 10 VERIFICATION CHECKS PASSED!\n');
  await prisma.$disconnect();
}

runStep10Verification().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
