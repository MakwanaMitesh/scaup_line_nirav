const { PrismaClient } = require('./backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function runStep08Verification() {
  console.log('====================================================');
  console.log('🚀 STEP 08 VERIFICATION: DYNAMIC CATEGORY FORM BUILDER');
  console.log('====================================================\n');

  // 1. Admin Login
  console.log('1. Authenticating Admin...');
  const loginRes = await fetch('http://localhost:5001/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@niravprint.com', password: 'Admin@Nirav2026' })
  }).then(r => r.json());

  if (!loginRes.success) throw new Error('Admin login failed: ' + loginRes.message);
  const token = loginRes.token;
  console.log('✅ Admin authenticated successfully.\n');

  // 2. Fetch Visiting Card Category
  const visitingCat = await prisma.category.findUnique({ where: { slug: 'visiting-card' } });
  console.log(`2. Target Category: ${visitingCat.name} (ID: ${visitingCat.id})`);

  // 3. Create a New Custom Field via Form Builder API
  console.log('3. Testing Admin Create Field API...');
  const createFieldRes = await fetch(`http://localhost:5001/api/admin/form-builder/categories/${visitingCat.id}/fields`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      label: 'Edge Gilding Color',
      fieldName: 'edge_gilding',
      fieldType: 'SELECT',
      options: ['Metallic Gold', 'Rose Gold', 'Silver Chrome', 'Matte Black Edge'],
      placeholder: 'Select luxury edge color',
      isRequired: true,
      helpText: 'Ultra-luxury foil applied to card edge perimeter'
    })
  }).then(r => r.json());

  if (!createFieldRes.success) throw new Error('Failed to create field: ' + createFieldRes.message);
  const createdFieldId = createFieldRes.data.id;
  console.log(`✅ Created Field: "${createFieldRes.data.label}" (Key: ${createFieldRes.data.fieldName}, ID: ${createdFieldId})`);

  // 4. Test Update Field API
  console.log('\n4. Testing Admin Update Field API...');
  const updateFieldRes = await fetch(`http://localhost:5001/api/admin/form-builder/fields/${createdFieldId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      label: 'Edge Gilding Luxury Tone',
      helpText: 'Foil stamped edge with protective sealant'
    })
  }).then(r => r.json());

  if (!updateFieldRes.success || updateFieldRes.data.label !== 'Edge Gilding Luxury Tone') {
    throw new Error('Update field failed: ' + JSON.stringify(updateFieldRes));
  }
  console.log(`✅ Field updated successfully: "${updateFieldRes.data.label}"`);

  // 5. Test Duplicate Field API
  console.log('\n5. Testing Admin Duplicate Field API...');
  const duplicateRes = await fetch(`http://localhost:5001/api/admin/form-builder/fields/${createdFieldId}/duplicate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  }).then(r => r.json());

  if (!duplicateRes.success) throw new Error('Duplicate failed: ' + duplicateRes.message);
  const duplicatedId = duplicateRes.data.id;
  console.log(`✅ Duplicated Field created: "${duplicateRes.data.label}" (Key: ${duplicateRes.data.fieldName})`);

  // 6. Test Public Category API reflection
  console.log('\n6. Testing Public API dynamic form reflection...');
  const publicCatRes = await fetch('http://localhost:5001/api/categories/visiting-card').then(r => r.json());
  const hasNewField = publicCatRes.data.formFields.some(f => f.id === createdFieldId);
  if (!hasNewField) throw new Error('Newly created field not reflected in public API!');
  console.log(`✅ Public API reflects active fields dynamically (Count: ${publicCatRes.data.formFields.length})`);

  // 7. Test Customer Enquiry Submission with the new dynamic field
  console.log('\n7. Submitting Customer Enquiry with dynamic field answers...');
  const enquiryPayload = {
    customer: {
      name: 'Aditya Mehta',
      phone: '9820011223',
      email: 'aditya@mehta.com',
      companyName: 'Mehta Jewelers',
      city: 'Ahmedabad'
    },
    items: [
      {
        categoryId: visitingCat.id,
        quantity: 1000,
        formValues: {
          card_type: 'Luxury Premium Card',
          card_size: 'Standard (3.5 x 2.0 inches)',
          paper_quality: '450 GSM Velvet Soft Touch',
          printing_side: 'Double Side (Front & Back)',
          quantity: '1,000 Cards',
          finishing: ['Velvet Touch', 'Gold Foil Stamping'],
          edge_gilding: 'Rose Gold',
          [`${createFieldRes.data.fieldName}_copy`]: 'Metallic Gold'
        },
        specifications: 'Please pack in velvet presentation box'
      }
    ],
    notes: 'Urgent for trade expo next week'
  };

  const submitRes = await fetch('http://localhost:5001/api/enquiries/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(enquiryPayload)
  }).then(r => r.json());

  if (!submitRes.success) throw new Error('Enquiry submission failed: ' + submitRes.message);
  console.log(`✅ Enquiry successfully persisted: ${submitRes.enquiryNumber}`);
  console.log(`✅ Generated WhatsApp URL: ${submitRes.whatsappUrl.slice(0, 75)}...`);

  // 8. Test Soft Deletion & Historical Answer Preservation
  console.log('\n8. Deleting dynamic field and verifying historical preservation...');
  const deleteRes = await fetch(`http://localhost:5001/api/admin/form-builder/fields/${createdFieldId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  }).then(r => r.json());

  if (!deleteRes.success) throw new Error('Field deletion failed: ' + deleteRes.message);
  console.log('✅ Field soft-deleted successfully.');

  // Clean duplicate too
  await fetch(`http://localhost:5001/api/admin/form-builder/fields/${duplicatedId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });

  // Verify historical enquiry still contains the answer and snapshot!
  const savedEnquiry = await prisma.enquiry.findUnique({
    where: { enquiryNumber: submitRes.enquiryNumber },
    include: { items: true }
  });

  const savedItem = savedEnquiry.items[0];
  const snapshot = savedItem.formValues._answersSnapshot;
  console.log(`✅ Saved Enquiry Item answers count: ${snapshot.length}`);
  const preservedEdgeGilding = snapshot.find(s => s.fieldId === createdFieldId || s.fieldName === 'edge_gilding');
  console.log('Preserved snapshot answer for deleted field:', preservedEdgeGilding);

  if (!preservedEdgeGilding || preservedEdgeGilding.value !== 'Rose Gold') {
    throw new Error('Historical preservation failed: snapshot not found or answer lost!');
  }
  console.log('✅ HISTORICAL DATA PRESERVATION 100% VERIFIED: Answers for soft-deleted fields remain intact in PostgreSQL!');

  console.log('\n🎉 ALL STEP 08 VERIFICATION CHECKS PASSED!\n');
  await prisma.$disconnect();
}

runStep08Verification().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
