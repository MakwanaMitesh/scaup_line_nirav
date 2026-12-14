const prisma = require('../config/db');
const { EnquiryStatus } = require('@prisma/client');
const { parseCustomerCode } = require('../utils/customerCode');
const { generateEnquiryNumber } = require('../utils/enquiryNumber');
const whatsAppService = require('../services/whatsAppService');

// Helper to normalize ServiceType
function normalizeServiceType(type) {
  if (!type) return 'DESIGN_AND_PRINTING';
  const str = String(type).trim().toUpperCase();
  if (str.includes('ONLY_DESIGN') || str === 'ONLY DESIGNING') return 'ONLY_DESIGNING';
  if (str.includes('ONLY_PRINT') || str === 'ONLY PRINTING') return 'ONLY_PRINTING';
  return 'DESIGN_AND_PRINTING';
}

function formatServiceTypeDisplay(serviceType) {
  switch (serviceType) {
    case 'ONLY_DESIGNING': return 'Only Designing';
    case 'ONLY_PRINTING': return 'Only Printing';
    case 'DESIGN_AND_PRINTING':
    default:
      return 'Design + Printing';
  }
}

// PUBLIC: POST /api/enquiries/submit
exports.submitPublicEnquiry = async (req, res) => {
  try {
    const { customer, items, notes } = req.body;

    if (!customer || !customer.phone) {
      return res.status(400).json({ success: false, message: 'Contact / WhatsApp phone number is required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one service/category must be selected' });
    }

    const cleanPhone = String(customer.phone).trim().replace(/\D/g, '');
    if (cleanPhone.length < 8) {
      return res.status(400).json({ success: false, message: 'Please enter a valid phone number' });
    }

    const normalizedCustomer = {
      ...customer,
      name: (customer.name && String(customer.name).trim()) ? String(customer.name).trim() : `Client (${customer.phone.trim()})`
    };

    const settings = await whatsAppService.getSettings();
    const targetPhone = settings.whatsappNumber || '919313058130';

    // Duplicate Prevention: check if identical submission received in last 45 seconds
    const fortyFiveSecondsAgo = new Date(Date.now() - 45 * 1000);
    const recentDuplicate = await prisma.enquiry.findFirst({
      where: {
        customer: { phone: cleanPhone },
        createdAt: { gte: fortyFiveSecondsAgo }
      },
      include: {
        customer: true,
        items: { include: { category: true } }
      }
    });

    if (recentDuplicate) {
      const clickUrls = whatsAppService.generateClickToChatUrls(targetPhone, recentDuplicate.whatsappMessage || '');
      return res.status(200).json({
        success: true,
        duplicatePrevented: true,
        enquiryId: recentDuplicate.id,
        enquiryNumber: recentDuplicate.enquiryNumber,
        whatsappUrl: clickUrls.universalUrl,
        whatsappWebUrl: clickUrls.webUrl,
        whatsappMobileUrl: clickUrls.mobileAppUrl,
        whatsappMessage: recentDuplicate.whatsappMessage,
        enquiry: recentDuplicate,
        message: 'Enquiry already received! Viewing confirmation summary.'
      });
    }

    // Process items & construct detailed specs with dynamic form validation
    const enquiryItemsData = [];
    const formattedItemSummaries = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const category = await prisma.category.findUnique({
        where: { id: item.categoryId },
        include: {
          formFields: {
            where: { isActive: true, isDeleted: false },
            orderBy: { sortOrder: 'asc' }
          }
        }
      });
      const catName = category ? category.name : 'Custom Item';
      const itemServiceType = normalizeServiceType(item.serviceType);
      const serviceTypeDisplay = formatServiceTypeDisplay(itemServiceType);

      // Validate required dynamic fields
      const submittedValues = item.formValues || {};
      const fieldAnswersSnapshot = [];

      if (category && category.formFields && category.formFields.length > 0) {
        for (const field of category.formFields) {
          const val = submittedValues[field.fieldName];

          // 1. Check Required validation
          if (field.isRequired) {
            const isEmpty = val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0);
            if (isEmpty) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" is required for ${catName}.`
              });
            }
          }

          // 2. Check Number validation
          if (val !== undefined && val !== null && val !== '' && field.fieldType === 'NUMBER') {
            const numVal = parseFloat(val);
            if (isNaN(numVal)) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" must be a valid number.`
              });
            }
            if (field.minVal !== null && field.minVal !== undefined && numVal < field.minVal) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" cannot be less than ${field.minVal}.`
              });
            }
            if (field.maxVal !== null && field.maxVal !== undefined && numVal > field.maxVal) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" cannot exceed ${field.maxVal}.`
              });
            }
          }

          // 3. Check String Length validation
          if (val && typeof val === 'string' && (field.fieldType === 'TEXT' || field.fieldType === 'TEXTAREA')) {
            if (field.minLen && val.length < field.minLen) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" must be at least ${field.minLen} characters.`
              });
            }
            if (field.maxLen && val.length > field.maxLen) {
              return res.status(400).json({
                success: false,
                message: `"${field.label}" cannot exceed ${field.maxLen} characters.`
              });
            }
          }

          // Create immutable snapshot record for this answer (skip empty optional values)
          const isNonEmpty = val !== undefined && val !== null && val !== '' && !(Array.isArray(val) && val.length === 0) && val !== false;
          if (isNonEmpty) {
            fieldAnswersSnapshot.push({
              fieldId: field.id,
              fieldName: field.fieldName,
              label: field.label,
              fieldType: field.fieldType,
              value: val,
              displayValue: Array.isArray(val) ? val.join(', ') : String(val)
            });
          }
        }
      }

      const cleanedSubmittedValues = {};
      Object.entries(submittedValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0) && v !== false) {
          cleanedSubmittedValues[k] = v;
        }
      });

      enquiryItemsData.push({
        categoryId: item.categoryId,
        serviceType: itemServiceType,
        quantity: parseInt(item.quantity) || 1,
        formValues: {
          ...cleanedSubmittedValues,
          _answersSnapshot: fieldAnswersSnapshot
        },
        specifications: item.specifications || null,
        attachments: (item.attachments || []).map(a => typeof a === 'string' ? a : (a?.url || String(a)))
      });

      formattedItemSummaries.push({
        index: i + 1,
        catName,
        serviceTypeDisplay,
        quantity: parseInt(item.quantity) || 1,
        answers: fieldAnswersSnapshot,
        notes: item.specifications || null,
        attachmentsCount: (item.attachments || []).length
      });
    }

    // Generate unique enquiry code
    let enquiryNumber = generateEnquiryNumber();
    let exists = await prisma.enquiry.findUnique({ where: { enquiryNumber } });
    while (exists) {
      enquiryNumber = generateEnquiryNumber();
      exists = await prisma.enquiry.findUnique({ where: { enquiryNumber } });
    }

    // 3. Build WhatsApp pre-filled message text using WhatsApp Service
    const itemsForWhatsApp = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cat = await prisma.category.findUnique({ where: { id: item.categoryId } });
      itemsForWhatsApp.push({
        ...enquiryItemsData[i],
        categoryName: cat ? cat.name : 'Custom Service'
      });
    }

    const waText = whatsAppService.formatEnquiryMessage({
      enquiryNumber,
      customer: normalizedCustomer,
      items: itemsForWhatsApp,
      notes,
      settings
    });

    const clickUrls = whatsAppService.generateClickToChatUrls(targetPhone, waText);

    // 4. Save Enquiry into PostgreSQL using Transaction
    const result = await prisma.$transaction(async (tx) => {
      // Upsert Customer
      const dbCustomer = await tx.customer.upsert({
        where: { phone: cleanPhone },
        update: {
          name: (customer.name && String(customer.name).trim()) ? String(customer.name).trim() : undefined,
          email: customer.email || undefined,
          companyName: customer.companyName || undefined,
          city: customer.city || undefined,
          state: customer.state || undefined,
          pincode: customer.pincode || undefined,
          address: customer.address || undefined
        },
        create: {
          name: normalizedCustomer.name,
          phone: cleanPhone,
          email: customer.email || null,
          companyName: customer.companyName || null,
          city: customer.city || null,
          state: customer.state || null,
          pincode: customer.pincode || null,
          address: customer.address || null
        }
      });

      // Create Enquiry with Items & Timeline
      const enquiry = await tx.enquiry.create({
        data: {
          enquiryNumber,
          customerId: dbCustomer.id,
          status: 'NEW',
          notes: notes || null,
          whatsappMessage: waText,
          items: {
            create: enquiryItemsData
          },
          activityTimeline: {
            create: {
              action: 'Enquiry submitted via customer website',
              performedBy: dbCustomer.phone,
              details: {
                itemCount: items.length,
                categories: formattedItemSummaries.map(s => s.catName)
              }
            }
          }
        },
        include: {
          customer: true,
          items: {
            include: { category: true }
          }
        }
      });

      return { customer: dbCustomer, enquiry };
    });

    return res.status(201).json({
      success: true,
      enquiryId: result.enquiry.id,
      enquiryNumber: result.enquiry.enquiryNumber,
      whatsappUrl: clickUrls.universalUrl,
      whatsappWebUrl: clickUrls.webUrl,
      whatsappMobileUrl: clickUrls.mobileAppUrl,
      whatsappMessage: waText,
      enquiry: result.enquiry,
      message: 'Enquiry successfully created and saved in database'
    });
  } catch (error) {
    console.error('Error submitting enquiry:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit enquiry' });
  }
};

// Text of the Contact page's WhatsApp message (the website builds the same).
function formatContactMessage({ name, phone, email, message }, businessName) {
  return `*PROJECT CONSULTATION - ${businessName || 'SCAUP LINE'}*\nName: ${name}\nPhone: ${phone}\nEmail: ${email || 'N/A'}\nMessage: ${message}`;
}

// PUBLIC: POST /api/contact
// The Contact page form. Saves the person as a customer (matched by phone, as
// with category enquiries) and the message as an enquiry from the contact form,
// so it shows in the admin under Customers and Enquiries. The website opens
// WhatsApp itself.
exports.submitContactMessage = async (req, res) => {
  try {
    const clip = (v, max) => String(v ?? '').trim().slice(0, max);
    const name = clip(req.body.name, 120);
    const rawPhone = clip(req.body.phone, 30);
    const email = clip(req.body.email, 160);
    const message = clip(req.body.message, 3000);
    const cleanPhone = rawPhone.replace(/\D/g, '');

    if (!name) return res.status(400).json({ success: false, message: 'Please enter your name' });
    if (cleanPhone.length < 8) return res.status(400).json({ success: false, message: 'Please enter a valid phone number' });
    if (!message) return res.status(400).json({ success: false, message: 'Please enter a message' });

    // The same message sent twice in a row (double click, resubmit) is kept once.
    const recent = await prisma.enquiry.findFirst({
      where: {
        source: 'CONTACT_FORM',
        notes: message,
        customer: { phone: cleanPhone },
        createdAt: { gte: new Date(Date.now() - 2 * 60 * 1000) }
      }
    });
    if (recent) {
      return res.status(200).json({ success: true, duplicatePrevented: true, enquiryNumber: recent.enquiryNumber });
    }

    const settings = await whatsAppService.getSettings();
    const waText = formatContactMessage({ name, phone: rawPhone, email, message }, settings.businessName);

    let enquiryNumber = generateEnquiryNumber();
    while (await prisma.enquiry.findUnique({ where: { enquiryNumber } })) enquiryNumber = generateEnquiryNumber();

    const enquiry = await prisma.$transaction(async (tx) => {
      const dbCustomer = await tx.customer.upsert({
        where: { phone: cleanPhone },
        update: { name, ...(email ? { email } : {}) },
        create: { name, phone: cleanPhone, email: email || null }
      });
      return tx.enquiry.create({
        data: {
          enquiryNumber,
          customerId: dbCustomer.id,
          source: 'CONTACT_FORM',
          status: 'NEW',
          notes: message,
          whatsappMessage: waText,
          activityTimeline: {
            create: {
              action: 'Message sent from the website Contact page',
              performedBy: dbCustomer.phone,
              details: { source: 'CONTACT_FORM' }
            }
          }
        }
      });
    });

    return res.status(201).json({ success: true, enquiryNumber: enquiry.enquiryNumber, message: 'Message saved' });
  } catch (error) {
    console.error('Error saving contact message:', error);
    return res.status(500).json({ success: false, message: 'Failed to save your message' });
  }
};

// PUBLIC: GET /api/enquiries/track/:enquiryNumber
// Allows customer to look up confirmation details without an account
exports.getPublicEnquiryByNumber = async (req, res) => {
  try {
    const { enquiryNumber } = req.params;

    const enquiry = await prisma.enquiry.findUnique({
      where: { enquiryNumber: enquiryNumber.toUpperCase().trim() },
      include: {
        customer: true,
        items: {
          include: {
            category: {
              select: { id: true, name: true, slug: true, coverImage: true, tagline: true }
            }
          }
        },
        activityTimeline: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    const settings = await whatsAppService.getSettings();
    const clickUrls = whatsAppService.generateClickToChatUrls(settings.whatsappNumber, enquiry.whatsappMessage || '');

    return res.json({
      success: true,
      data: {
        ...enquiry,
        whatsappUrl: clickUrls.universalUrl,
        whatsappWebUrl: clickUrls.webUrl,
        whatsappMobileUrl: clickUrls.mobileAppUrl,
        whatsappNumber: settings.whatsappNumber,
        businessName: settings.businessName
      }
    });
  } catch (error) {
    console.error('Error fetching public enquiry details:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch enquiry details' });
  }
};

// ADMIN: GET /api/admin/enquiries
// Supports search (ID, customer name, phone), category filter, status filter, date range, and pagination
exports.getAdminEnquiries = async (req, res) => {
  try {
    const {
      status,
      source,
      search,
      categoryId,
      startDate,
      endDate,
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortDir = 'desc'
    } = req.query;

    const whereClause = {};

    // 1. Status Filter
    if (status && status !== 'ALL') {
      whereClause.status = status;
    }

    // Source Filter: category form or Contact page
    if (['CATEGORY_FORM', 'CONTACT_FORM'].includes(source)) {
      whereClause.source = source;
    }

    // 2. Search Filter (Enquiry ID, Customer Code, Customer Name, Company, Phone)
    const codeNumber = parseCustomerCode(search);
    if (codeNumber) {
      whereClause.customer = { customerNumber: codeNumber };
    } else if (search && search.trim()) {
      const q = search.trim();
      const cleanPhone = q.replace(/\D/g, '');
      whereClause.OR = [
        { enquiryNumber: { contains: q, mode: 'insensitive' } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { customer: { companyName: { contains: q, mode: 'insensitive' } } },
        ...(cleanPhone.length >= 3 ? [{ customer: { phone: { contains: cleanPhone } } }] : [])
      ];
    }

    // 3. Category Filter
    if (categoryId && categoryId !== 'ALL') {
      whereClause.items = {
        some: { categoryId }
      };
    }

    // 4. Date Range Filter
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        whereClause.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        // End of the day
        const endD = new Date(endDate);
        endD.setHours(23, 59, 59, 999);
        whereClause.createdAt.lte = endD;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const skip = (pageNum - 1) * limitNum;

    const [total, enquiries] = await Promise.all([
      prisma.enquiry.count({ where: whereClause }),
      prisma.enquiry.findMany({
        where: whereClause,
        skip,
        take: limitNum,
        orderBy: { [sortBy]: sortDir.toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          customer: true,
          items: {
            include: { category: true }
          },
          quotations: {
            include: { payments: true }
          },
          designRevisions: true,
          printJob: true,
          qualityCheck: true,
          packaging: true,
          courierDelivery: true,
          activityTimeline: { orderBy: { createdAt: 'desc' } }
        }
      })
    ]);

    // Format customer WhatsApp quick chat links
    const enriched = enquiries.map(e => {
      const cleanPhone = e.customer ? e.customer.phone.replace(/\D/g, '') : '';
      const chatMessage = `Hello ${e.customer?.name || 'Customer'}, regarding your Enquiry #${e.enquiryNumber} on SCAUP LINE Printing & Packaging...`;
      return {
        ...e,
        whatsappCustomerUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(chatMessage)}`
      };
    });

    // Executive counts for Dashboard & metric cards
    const allEnquiries = await prisma.enquiry.findMany({
      include: { quotations: { include: { payments: true } } }
    });

    const activeOrderCount = allEnquiries.filter(e =>
      ['NEW', 'CONTACTED', 'REQUIREMENT_DISCUSSION', 'QUOTATION_PENDING', 'QUOTATION_SENT', 'UNDER_REVIEW', 'QUOTED', 'DESIGN_IN_PROGRESS', 'PRINT_QUEUE'].includes(e.status)
    ).length;
    const successCount = allEnquiries.filter(e =>
      ['CONVERTED_TO_ORDER', 'DELIVERED', 'PRINTING_COMPLETED', 'QC_PASSED'].includes(e.status)
    ).length;
    const deliveryCount = allEnquiries.filter(e =>
      ['READY_TO_DISPATCH', 'DISPATCHED'].includes(e.status)
    ).length;
    const pendingCount = allEnquiries.filter(e =>
      ['NEW', 'QUOTATION_PENDING', 'DESIGN_APPROVAL', 'QC_IN_PROGRESS'].includes(e.status)
    ).length;

    let totalRevenue = 0;
    let onlineRevenue = 0;
    let cashRevenue = 0;

    allEnquiries.forEach(e => {
      e.quotations.forEach(q => {
        q.payments.forEach(p => {
          totalRevenue += p.amountPaid;
          if (p.paymentMethod === 'CASH') {
            cashRevenue += p.amountPaid;
          } else {
            onlineRevenue += p.amountPaid;
          }
        });
      });
    });

    return res.json({
      success: true,
      data: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      },
      metrics: {
        totalOrders: allEnquiries.length,
        activeOrders: activeOrderCount,
        successOrders: successCount,
        deliveryOrders: deliveryCount,
        pendingOrders: pendingCount,
        revenue: {
          total: totalRevenue,
          online: onlineRevenue,
          cash: cashRevenue
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin enquiries:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve enquiries' });
  }
};

// ADMIN: GET /api/admin/enquiries/:id
exports.getAdminEnquiryById = async (req, res) => {
  try {
    const { id } = req.params;
    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { category: true } },
        quotations: { include: { payments: true } },
        designRevisions: { orderBy: { versionNumber: 'desc' } },
        printJob: true,
        qualityCheck: true,
        packaging: true,
        courierDelivery: true,
        activityTimeline: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    const cleanPhone = enquiry.customer ? enquiry.customer.phone.replace(/\D/g, '') : '';
    const chatMessage = `Hello ${enquiry.customer?.name || 'Customer'}, regarding your Enquiry #${enquiry.enquiryNumber} on SCAUP LINE Printing & Packaging...`;

    return res.json({
      success: true,
      data: {
        ...enquiry,
        whatsappCustomerUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(chatMessage)}`
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch enquiry details' });
  }
};

// ADMIN: PATCH /api/admin/enquiries/:id/status
exports.updateEnquiryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!Object.values(EnquiryStatus).includes(status)) {
      return res.status(400).json({ success: false, message: 'Unknown status. Please choose one from the list.' });
    }

    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    const updated = await prisma.enquiry.update({
      where: { id },
      data: { status }
    });

    const adminEmail = req.admin?.email || 'Admin Staff';

    await prisma.activityTimeline.create({
      data: {
        enquiryId: id,
        action: `Status updated from ${existing.status} to ${status}`,
        performedBy: adminEmail,
        details: { oldStatus: existing.status, newStatus: status, notes }
      }
    });

    return res.json({
      success: true,
      data: updated,
      message: `Enquiry status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update enquiry status' });
  }
};

// ADMIN: POST /api/admin/enquiries/:id/notes
// Appends an internal staff note to the enquiry timeline
exports.addEnquiryInternalNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({ success: false, message: 'Note text is required' });
    }

    const adminEmail = req.admin?.email || 'Admin Staff';

    const timelineEntry = await prisma.activityTimeline.create({
      data: {
        enquiryId: id,
        action: `Internal Note: ${note.trim()}`,
        performedBy: adminEmail,
        details: { note: note.trim(), date: new Date().toISOString() }
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Internal note added successfully',
      data: timelineEntry
    });
  } catch (error) {
    console.error('Error adding internal note:', error);
    return res.status(500).json({ success: false, message: 'Failed to add internal note' });
  }
};
