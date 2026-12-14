/**
 * quotationController.js
 * Comprehensive Quotation Management Controller:
 * CRUD, Server-side Financial Calculations, PDF Generation, Revision History,
 * WhatsApp Sharing, and Duplicate-guarded Order Conversion.
 */

const prisma = require('../config/db');
const { parseCustomerCode } = require('../utils/customerCode');
const { generateEnquiryNumber } = require('../utils/enquiryNumber');
const quotationService = require('../services/quotationService');
const pdfService = require('../services/pdfService');
const whatsAppService = require('../services/whatsAppService');
const path = require('path');
const fs = require('fs');

// ADMIN: GET /api/admin/quotations
// List quotations with pagination, search, status filter, and executive totals
exports.getQuotations = async (req, res) => {
  try {
    const {
      search,
      status,
      page = 1,
      limit = 15,
      sortBy = 'createdAt',
      sortDir = 'desc'
    } = req.query;

    const where = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    const codeNumber = parseCustomerCode(search);
    if (codeNumber) {
      // Customer code (SCL-0012): that customer's quotations.
      where.OR = [
        { customer: { customerNumber: codeNumber } },
        { enquiry: { customer: { customerNumber: codeNumber } } }
      ];
    } else if (search && search.trim()) {
      const q = search.trim();
      const cleanDigits = q.replace(/\D/g, '');
      where.OR = [
        { quotationNumber: { contains: q, mode: 'insensitive' } },
        { enquiry: { enquiryNumber: { contains: q, mode: 'insensitive' } } },
        { enquiry: { customer: { name: { contains: q, mode: 'insensitive' } } } },
        { customer: { name: { contains: q, mode: 'insensitive' } } },
        { customer: { companyName: { contains: q, mode: 'insensitive' } } },
        { customerSnapshot: { path: ['name'], string_contains: q } },
        { enquiry: { customer: { companyName: { contains: q, mode: 'insensitive' } } } },
        ...(cleanDigits.length >= 4 ? [
          { enquiry: { customer: { phone: { contains: cleanDigits } } } },
          { customer: { phone: { contains: cleanDigits } } }
        ] : [])
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 15);
    const skip = (pageNum - 1) * limitNum;

    const [total, quotations, allQuotes] = await Promise.all([
      prisma.quotation.count({ where }),
      prisma.quotation.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [sortBy]: sortDir.toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          enquiry: {
            include: { customer: true }
          },
          customer: true,
          items: true,
          _count: {
            select: { revisions: true, payments: true }
          }
        }
      }),
      // Executive totals for dashboard summary cards
      prisma.quotation.findMany({
        select: {
          status: true,
          grandTotal: true,
          convertedToOrder: true
        }
      })
    ]);

    const stats = {
      totalCount: allQuotes.length,
      acceptedCount: allQuotes.filter(q => q.status === 'ACCEPTED' || q.convertedToOrder).length,
      pendingCount: allQuotes.filter(q => q.status === 'SENT' || q.status === 'DRAFT').length,
      totalQuotedValue: allQuotes.reduce((acc, q) => acc + (q.grandTotal || 0), 0)
    };

    return res.json({
      success: true,
      data: quotations,
      stats,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching quotations:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve quotations' });
  }
};

// Name/phone typed in for a quotation without a customer (printed on the PDF).
function manualRecipient(name, phone) {
  const n = String(name || '').trim().slice(0, 120);
  const p = String(phone || '').trim().slice(0, 30);
  return n || p ? { name: n || null, phone: p || null } : null;
}

// ADMIN: GET /api/admin/quotations/:id
// Detailed quotation view with items, revisions history, customer, and live WhatsApp sharing URLs
exports.getQuotationById = async (req, res) => {
  try {
    const { id } = req.params;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        enquiry: {
          include: { customer: true, items: { include: { category: true } } }
        },
        customer: true,
        items: {
          orderBy: { sortOrder: 'asc' }
        },
        revisions: {
          orderBy: { revisionNumber: 'desc' }
        },
        payments: {
          orderBy: { paidAt: 'desc' }
        }
      }
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    const customerObj = quotation.customer || quotation.enquiry?.customer || quotation.customerSnapshot || {};
    const businessSettings = await whatsAppService.getSettings();

    const host = req.get('host') || 'localhost:5001';
    const protocol = req.protocol || 'http';
    const pdfPublicUrl = quotation.pdfUrl ? `${protocol}://${host}${quotation.pdfUrl}` : null;

    const waText = quotationService.formatQuotationWhatsAppMessage({
      quotation,
      customer: customerObj,
      businessSettings,
      pdfPublicUrl
    });

    const targetPhone = customerObj.phone ? customerObj.phone.replace(/\D/g, '') : '';
    const clickUrls = whatsAppService.generateClickToChatUrls(targetPhone, waText);

    return res.json({
      success: true,
      data: {
        ...quotation,
        pdfPublicUrl,
        whatsappMessage: waText,
        whatsappCustomerUrl: clickUrls.universalUrl,
        whatsappWebUrl: clickUrls.webUrl
      }
    });
  } catch (error) {
    console.error('Error fetching quotation details:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve quotation details' });
  }
};

// ADMIN: POST /api/admin/quotations
// Create a quotation with strict server-side calculation & PDF generation.
// Customer and enquiry are both optional:
//   enquiryId               → for that enquiry (and its customer)
//   customerId (no enquiry) → for that customer
//   neither                 → no customer; customerName / customerPhone are
//                             optional and only printed on the quotation
exports.createQuotation = async (req, res) => {
  try {
    const {
      enquiryId,
      customerId,
      validUntil,
      serviceDescription,
      items,
      discount,
      taxPercent,
      courierCharges,
      shippingCost,
      advanceAmount,
      advancePercent,
      termsConditions,
      customerName,
      customerPhone,
      status = 'DRAFT'
    } = req.body;

    // 1. Fetch Enquiry & Customer (both optional)
    let enquiry = null;
    let customer = null;
    if (enquiryId) {
      enquiry = await prisma.enquiry.findUnique({
        where: { id: enquiryId },
        include: { customer: true, items: { include: { category: true } } }
      });
      if (!enquiry) {
        return res.status(404).json({ success: false, message: 'Enquiry not found' });
      }
      customer = enquiry.customer;
    } else if (customerId) {
      customer = await prisma.customer.findUnique({ where: { id: customerId } });
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
      }
    }

    const hasItems = Array.isArray(items) && items.length > 0;
    if (!enquiry && !hasItems) {
      return res.status(400).json({ success: false, message: 'Add at least one item to the quotation' });
    }

    const finalCustomerId = customer?.id || null;

    // Snapshot customer details for historical preservation
    const customerSnapshot = customer ? {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      companyName: customer.companyName,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode
    } : manualRecipient(customerName, customerPhone);

    // 2. Prepare items for calculation
    // If no line items passed, pre-populate from enquiry items
    let rawItems = items;
    if (!rawItems || !Array.isArray(rawItems) || rawItems.length === 0) {
      rawItems = (enquiry?.items || []).map((ei, idx) => ({
        title: `${ei.category?.name || 'Printing Service'} (${ei.serviceType.replace(/_/g, ' ')})`,
        description: ei.specifications || (ei.formValues ? Object.entries(ei.formValues).filter(([k]) => !k.startsWith('_')).map(([k, v]) => `${k}: ${v}`).join(', ') : ''),
        quantity: ei.quantity || 1,
        unitPrice: 0,
        designCharges: 0,
        printingCharges: 0,
        materialCharges: 0,
        finishingCharges: 0,
        additionalCharges: 0,
        sortOrder: idx
      }));
    }

    // 3. Perform STRICT server-side calculations (Never trust client totals)
    const financials = quotationService.calculateQuotationFinancials({
      items: rawItems,
      discount,
      taxPercent,
      courierCharges,
      shippingCost,
      advanceAmount,
      advancePercent
    });

    const quotationNumber = quotationService.generateQuotationNumber();
    const defaultTerms = termsConditions ||
      '1. 50% advance required before production begins; balance prior to dispatch.\n' +
      '2. Production schedule begins upon final artwork proof approval.\n' +
      '3. Quoted prices include standard finishing; taxes and shipping as specified above.';

    // 4. Save Quotation and Line Items in DB Transaction
    const newQuotation = await prisma.$transaction(async (tx) => {
      const createdQuote = await tx.quotation.create({
        data: {
          quotationNumber,
          revisionNumber: 1,
          enquiryId: enquiry?.id || null,
          customerId: finalCustomerId,
          customerSnapshot,
          validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default 7 days
          serviceDescription: serviceDescription || null,
          designCharges: financials.designCharges,
          printingCharges: financials.printingCharges,
          materialCharges: financials.materialCharges,
          finishingCharges: financials.finishingCharges,
          additionalCharges: financials.additionalCharges,
          subtotal: financials.subtotal,
          discount: financials.discount,
          taxableAmount: financials.taxableAmount,
          taxPercent: financials.taxPercent,
          taxAmount: financials.taxAmount,
          courierCharges: financials.courierCharges,
          shippingCost: financials.shippingCost,
          grandTotal: financials.grandTotal,
          advanceAmount: financials.advanceAmount,
          remainingAmount: financials.remainingAmount,
          status,
          termsConditions: defaultTerms,
          items: {
            create: financials.items.map(item => ({
              title: item.title,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              designCharges: item.designCharges,
              printingCharges: item.printingCharges,
              materialCharges: item.materialCharges,
              finishingCharges: item.finishingCharges,
              additionalCharges: item.additionalCharges,
              lineTotal: item.lineTotal,
              sortOrder: item.sortOrder
            }))
          }
        },
        include: { items: true }
      });

      // Save initial Revision 1 snapshot
      await tx.quotationRevision.create({
        data: {
          quotationId: createdQuote.id,
          revisionNumber: 1,
          snapshot: {
            quotationNumber,
            financials,
            customer: customerSnapshot,
            validUntil,
            terms: defaultTerms,
            createdAt: new Date().toISOString()
          },
          reason: 'Initial quotation issued',
          createdBy: req.admin?.email || 'Admin Staff'
        }
      });

      // Update Enquiry estimated cost & status, and its timeline (when linked)
      if (enquiry) {
        const newEnquiryStatus = status === 'SENT' ? 'QUOTATION_SENT' : 'QUOTATION_PENDING';
        await tx.enquiry.update({
          where: { id: enquiry.id },
          data: {
            status: newEnquiryStatus,
            totalEstimatedCost: financials.grandTotal
          }
        });

        await tx.activityTimeline.create({
          data: {
            enquiryId: enquiry.id,
            action: `Quotation #${quotationNumber} created (Grand Total: ₹${financials.grandTotal})`,
            performedBy: req.admin?.email || 'Admin Staff',
            details: { quotationId: createdQuote.id, grandTotal: financials.grandTotal, status }
          }
        });
      }

      return createdQuote;
    });

    // 5. Generate Professional Branded PDF
    const businessSettings = await whatsAppService.getSettings();
    let pdfUrl = null;
    try {
      const pdfResult = await pdfService.generateQuotationPDF(newQuotation, customer, businessSettings);
      pdfUrl = pdfResult.publicUrl;
      await prisma.quotation.update({
        where: { id: newQuotation.id },
        data: { pdfUrl }
      });
      newQuotation.pdfUrl = pdfUrl;
    } catch (pdfErr) {
      console.error('PDF generation warning:', pdfErr);
    }

    return res.status(201).json({
      success: true,
      message: 'Quotation created successfully',
      data: newQuotation
    });
  } catch (error) {
    console.error('Error creating quotation:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to create quotation' });
  }
};

// ADMIN: PUT /api/admin/quotations/:id
// Update quotation, re-calculate financials, store revision snapshot, and regenerate PDF
exports.updateQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      validUntil,
      serviceDescription,
      items,
      discount,
      taxPercent,
      courierCharges,
      shippingCost,
      advanceAmount,
      advancePercent,
      termsConditions,
      status,
      revisionReason,
      customerId,
      enquiryId,
      customerName,
      customerPhone
    } = req.body;

    const existing = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: true,
        enquiry: { include: { customer: true } },
        customer: true
      }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    if (existing.convertedToOrder) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit quotation: it has already been converted into a production order.'
      });
    }

    // A quotation not yet linked to an enquiry may have its customer / enquiry
    // set or changed here.
    const link = {};
    let linkedCustomer = existing.customer || existing.enquiry?.customer || null;
    if (!existing.enquiryId && (customerId !== undefined || enquiryId !== undefined)) {
      if (enquiryId) {
        const enq = await prisma.enquiry.findUnique({ where: { id: enquiryId }, include: { customer: true } });
        if (!enq) return res.status(404).json({ success: false, message: 'Enquiry not found' });
        linkedCustomer = enq.customer;
        link.enquiryId = enq.id;
      } else if (customerId) {
        linkedCustomer = await prisma.customer.findUnique({ where: { id: customerId } });
        if (!linkedCustomer) return res.status(404).json({ success: false, message: 'Customer not found' });
      } else {
        linkedCustomer = null;
      }
      link.customerId = linkedCustomer?.id || null;
      link.customerSnapshot = linkedCustomer ? {
        id: linkedCustomer.id,
        name: linkedCustomer.name,
        phone: linkedCustomer.phone,
        email: linkedCustomer.email,
        companyName: linkedCustomer.companyName,
        address: linkedCustomer.address,
        city: linkedCustomer.city,
        state: linkedCustomer.state,
        pincode: linkedCustomer.pincode
      } : (manualRecipient(customerName, customerPhone) ?? null);
    }

    // Perform strict server-side calculation
    const rawItems = Array.isArray(items) && items.length > 0 ? items : existing.items;
    const financials = quotationService.calculateQuotationFinancials({
      items: rawItems,
      discount: discount !== undefined ? discount : existing.discount,
      taxPercent: taxPercent !== undefined ? taxPercent : existing.taxPercent,
      courierCharges: courierCharges !== undefined ? courierCharges : (shippingCost !== undefined ? shippingCost : existing.courierCharges),
      advanceAmount,
      advancePercent
    });

    const nextRevision = existing.revisionNumber + 1;

    // Update in transaction
    const updated = await prisma.$transaction(async (tx) => {
      // 1. Delete old items and insert updated items
      await tx.quotationItem.deleteMany({ where: { quotationId: id } });

      const quote = await tx.quotation.update({
        where: { id },
        data: {
          ...link,
          revisionNumber: nextRevision,
          validUntil: validUntil ? new Date(validUntil) : existing.validUntil,
          serviceDescription: serviceDescription !== undefined ? serviceDescription : existing.serviceDescription,
          designCharges: financials.designCharges,
          printingCharges: financials.printingCharges,
          materialCharges: financials.materialCharges,
          finishingCharges: financials.finishingCharges,
          additionalCharges: financials.additionalCharges,
          subtotal: financials.subtotal,
          discount: financials.discount,
          taxableAmount: financials.taxableAmount,
          taxPercent: financials.taxPercent,
          taxAmount: financials.taxAmount,
          courierCharges: financials.courierCharges,
          shippingCost: financials.shippingCost,
          grandTotal: financials.grandTotal,
          advanceAmount: financials.advanceAmount,
          remainingAmount: financials.remainingAmount,
          status: status || existing.status,
          termsConditions: termsConditions || existing.termsConditions,
          items: {
            create: financials.items.map(item => ({
              title: item.title,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              designCharges: item.designCharges,
              printingCharges: item.printingCharges,
              materialCharges: item.materialCharges,
              finishingCharges: item.finishingCharges,
              additionalCharges: item.additionalCharges,
              lineTotal: item.lineTotal,
              sortOrder: item.sortOrder
            }))
          }
        },
        include: { items: true }
      });

      // 2. Save immutable revision record
      await tx.quotationRevision.create({
        data: {
          quotationId: id,
          revisionNumber: nextRevision,
          snapshot: {
            quotationNumber: existing.quotationNumber,
            financials,
            reason: revisionReason || 'Pricing / specifications updated',
            updatedAt: new Date().toISOString()
          },
          reason: revisionReason || 'Pricing / specifications updated',
          createdBy: req.admin?.email || 'Admin Staff'
        }
      });

      // 3. Update the enquiry's estimated total and timeline (when linked)
      const linkedEnquiryId = link.enquiryId || existing.enquiryId;
      if (linkedEnquiryId) {
        await tx.enquiry.update({
          where: { id: linkedEnquiryId },
          data: { totalEstimatedCost: financials.grandTotal }
        });

        await tx.activityTimeline.create({
          data: {
            enquiryId: linkedEnquiryId,
            action: `Quotation #${existing.quotationNumber} updated to Rev-${nextRevision}`,
            performedBy: req.admin?.email || 'Admin Staff',
            details: { revisionNumber: nextRevision, grandTotal: financials.grandTotal }
          }
        });
      }

      return quote;
    });

    // Regenerate PDF
    const customer = linkedCustomer;
    const businessSettings = await whatsAppService.getSettings();
    try {
      const pdfResult = await pdfService.generateQuotationPDF(updated, customer, businessSettings);
      await prisma.quotation.update({
        where: { id },
        data: { pdfUrl: pdfResult.publicUrl }
      });
      updated.pdfUrl = pdfResult.publicUrl;
    } catch (pdfErr) {
      console.error('PDF regeneration warning:', pdfErr);
    }

    return res.json({
      success: true,
      message: `Quotation updated successfully (Revision ${nextRevision})`,
      data: updated
    });
  } catch (error) {
    console.error('Error updating quotation:', error);
    return res.status(500).json({ success: false, message: 'Failed to update quotation' });
  }
};

// ADMIN: PATCH /api/admin/quotations/:id/status
// Mark quotation as Accepted, Rejected, Expired, or Sent
exports.updateQuotationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const validStatuses = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: { enquiry: true }
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    const updated = await prisma.quotation.update({
      where: { id },
      data: { status }
    });

    // Sync enquiry status if relevant
    let enquiryStatus = null;
    if (status === 'SENT') enquiryStatus = 'QUOTATION_SENT';
    if (status === 'ACCEPTED') enquiryStatus = 'REQUIREMENT_DISCUSSION';
    if (status === 'REJECTED') enquiryStatus = 'NOT_INTERESTED';

    if (enquiryStatus && quotation.enquiryId) {
      await prisma.enquiry.update({
        where: { id: quotation.enquiryId },
        data: { status: enquiryStatus }
      });
    }

    if (quotation.enquiryId) {
      await prisma.activityTimeline.create({
        data: {
          enquiryId: quotation.enquiryId,
          action: `Quotation #${quotation.quotationNumber} marked as ${status}`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: { oldStatus: quotation.status, newStatus: status, note }
        }
      });
    }

    return res.json({
      success: true,
      message: `Quotation status updated to ${status}`,
      data: updated
    });
  } catch (error) {
    console.error('Error updating quotation status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update quotation status' });
  }
};

// ADMIN: POST /api/admin/quotations/:id/convert-to-order
// Convert accepted quotation into an order with STRICT duplicate conversion protection
exports.convertQuotationToOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { advancePaymentMethod = 'UPI_WHATSAPP', transactionRef, notes } = req.body;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        enquiry: {
          include: { customer: true, items: true }
        },
        customer: true,
        items: true,
        payments: true
      }
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    // STRICT DUPLICATE GUARD
    if (quotation.convertedToOrder) {
      return res.status(400).json({
        success: false,
        message: `Quotation #${quotation.quotationNumber} has already been converted into an order on ${new Date(quotation.convertedAt).toLocaleDateString('en-IN')}. Duplicate conversion is prevented.`
      });
    }

    // Orders are tracked on an enquiry. A quotation made without one needs a
    // customer; an enquiry is then created for it here.
    if (!quotation.enquiryId && !quotation.customerId) {
      return res.status(400).json({
        success: false,
        message: 'This quotation has no customer. Edit it and select a customer before converting it to an order.'
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      let enquiryId = quotation.enquiryId;
      let cust = quotation.enquiry?.customer || quotation.customer;
      let totalQuantity = (quotation.enquiry?.items || []).reduce((acc, it) => acc + it.quantity, 0);

      if (!enquiryId) {
        let enquiryNumber = generateEnquiryNumber();
        while (await tx.enquiry.findUnique({ where: { enquiryNumber } })) enquiryNumber = generateEnquiryNumber();
        const created = await tx.enquiry.create({
          data: {
            enquiryNumber,
            customerId: quotation.customerId,
            source: 'ADMIN',
            status: 'QUOTATION_SENT',
            notes: `Created from Quotation #${quotation.quotationNumber}`,
            activityTimeline: {
              create: {
                action: `Enquiry created from Quotation #${quotation.quotationNumber}`,
                performedBy: req.admin?.email || 'Admin Staff'
              }
            }
          }
        });
        enquiryId = created.id;
        totalQuantity = (quotation.items || []).reduce((acc, it) => acc + (it.quantity || 0), 0);
      }

      // 1. Mark Quotation as ACCEPTED and convertedToOrder
      const updatedQuote = await tx.quotation.update({
        where: { id },
        data: {
          enquiryId,
          status: 'ACCEPTED',
          convertedToOrder: true,
          convertedAt: new Date()
        }
      });

      // 2. Update Enquiry status to CONVERTED_TO_ORDER
      const updatedEnquiry = await tx.enquiry.update({
        where: { id: enquiryId },
        data: {
          status: 'CONVERTED_TO_ORDER',
          totalEstimatedCost: quotation.grandTotal
        }
      });

      // 3. Record advance payment if not already recorded
      let paymentRecord = null;
      if (quotation.advanceAmount > 0 && quotation.payments.length === 0) {
        paymentRecord = await tx.paymentRecord.create({
          data: {
            quotationId: id,
            amountPaid: quotation.advanceAmount,
            paymentMethod: advancePaymentMethod,
            transactionRef: transactionRef || `ADV-${Date.now().toString().slice(-6)}`,
            paymentStatus: 'ADVANCE_PAID',
            notes: notes || 'Advance deposit upon order conversion'
          }
        });
      }

      // 4. Initialize Production Pipeline Records if not present
      // A. PrintJob
      await tx.printJob.upsert({
        where: { enquiryId: enquiryId },
        create: {
          enquiryId: enquiryId,
          totalQuantity: totalQuantity || 1,
          status: 'QUEUED',
          operatorNotes: 'Production initiated from approved Quotation #' + quotation.quotationNumber
        },
        update: {}
      });

      // B. QualityCheck
      await tx.qualityCheck.upsert({
        where: { enquiryId: enquiryId },
        create: {
          enquiryId: enquiryId,
          inspectorName: 'Chief QC Inspector',
          status: 'PENDING'
        },
        update: {}
      });

      // C. PackagingRecord
      await tx.packagingRecord.upsert({
        where: { enquiryId: enquiryId },
        create: {
          enquiryId: enquiryId,
          packagingType: 'Protective Moisture-proof Packaging',
          status: 'PENDING'
        },
        update: {}
      });

      // D. CourierDelivery
      const deliveryAddress = [cust?.address, cust?.city, cust?.state, cust?.pincode].filter(Boolean).join(', ') || 'Customer Delivery Address';

      await tx.courierDelivery.upsert({
        where: { enquiryId: enquiryId },
        create: {
          enquiryId: enquiryId,
          courierPartner: 'BlueDart / Delhivery Surface',
          recipientAddress: deliveryAddress,
          status: 'LABEL_CREATED'
        },
        update: {}
      });

      // 5. Activity Timeline Record
      await tx.activityTimeline.create({
        data: {
          enquiryId: enquiryId,
          action: `Quotation #${quotation.quotationNumber} converted to Confirmed Production Order`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: {
            quotationId: id,
            grandTotal: quotation.grandTotal,
            advancePaid: quotation.advanceAmount,
            remainingDue: quotation.remainingAmount
          }
        }
      });

      return { quotation: updatedQuote, enquiry: updatedEnquiry, payment: paymentRecord };
    });

    return res.status(200).json({
      success: true,
      message: `Quotation #${quotation.quotationNumber} successfully converted to Confirmed Production Order!`,
      data: result
    });
  } catch (error) {
    console.error('Error converting quotation to order:', error);
    return res.status(500).json({ success: false, message: 'Failed to convert quotation to order' });
  }
};

// PUBLIC/ADMIN: GET /api/admin/quotations/:id/pdf
// Stream or download quotation PDF
exports.downloadQuotationPDF = async (req, res) => {
  try {
    const { id } = req.params;

    const quotation = await prisma.quotation.findUnique({
      where: { id },
      include: {
        items: true,
        customer: true,
        enquiry: { include: { customer: true } }
      }
    });

    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found' });
    }

    const filename = `${quotation.quotationNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const filePath = path.join(__dirname, '../../uploads/quotations', filename);

    // Always regenerate on demand so latest BusinessSettings & layout apply cleanly
    const customer = quotation.customer || quotation.enquiry?.customer;
    const businessSettings = await whatsAppService.getSettings();
    await pdfService.generateQuotationPDF(quotation, customer, businessSettings);

    return res.download(filePath, `Quotation_${quotation.quotationNumber}.pdf`);
  } catch (error) {
    console.error('Error downloading quotation PDF:', error);
    return res.status(500).json({ success: false, message: 'Failed to download quotation PDF' });
  }
};
