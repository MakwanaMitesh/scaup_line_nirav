const prisma = require('../config/db');

// Helper to generate quotation number
function generateQuotationNumber() {
  return `QUO-${Date.now().toString().slice(-6)}`;
}

// --------------------------------------------------------------------------
// 1. QUOTATION & PAYMENT MANAGEMENT
// --------------------------------------------------------------------------
exports.createQuotation = async (req, res) => {
  try {
    const { enquiryId, subtotal, discount, taxPercent, shippingCost, termsConditions, itemPrices } = req.body;

    const numSubtotal = parseFloat(subtotal) || 0;
    const numDiscount = parseFloat(discount) || 0;
    const numTaxPercent = parseFloat(taxPercent) || 18;
    const numShipping = parseFloat(shippingCost) || 0;

    const taxableAmount = Math.max(0, numSubtotal - numDiscount);
    const taxAmount = (taxableAmount * numTaxPercent) / 100;
    const grandTotal = taxableAmount + taxAmount + numShipping;

    const quotation = await prisma.quotation.create({
      data: {
        quotationNumber: generateQuotationNumber(),
        enquiryId,
        subtotal: numSubtotal,
        discount: numDiscount,
        taxPercent: numTaxPercent,
        taxAmount,
        shippingCost: numShipping,
        grandTotal,
        status: 'SENT',
        termsConditions: termsConditions || 'Standard 50% advance required before production begins. Balance prior to courier dispatch.'
      }
    });

    // Update enquiry status to QUOTED and update totalEstimatedCost
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        status: 'QUOTED',
        totalEstimatedCost: grandTotal
      }
    });

    // If item specific unit prices are sent, update items
    if (itemPrices && typeof itemPrices === 'object') {
      for (const [itemId, priceData] of Object.entries(itemPrices)) {
        await prisma.enquiryItem.update({
          where: { id: itemId },
          data: {
            unitQuotedPrice: parseFloat(priceData.unitPrice) || 0,
            totalQuotedPrice: parseFloat(priceData.totalPrice) || 0
          }
        });
      }
    }

    // Add activity
    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Quotation ${quotation.quotationNumber} generated (Total: ₹${grandTotal.toFixed(2)})`,
        performedBy: req.admin?.name || 'Admin',
        details: { quotationId: quotation.id, grandTotal }
      }
    });

    return res.status(201).json({ success: true, data: quotation, message: 'Quotation created successfully' });
  } catch (error) {
    console.error('Error creating quotation:', error);
    return res.status(500).json({ success: false, message: 'Failed to create quotation' });
  }
};

exports.recordPayment = async (req, res) => {
  try {
    const { quotationId, amountPaid, paymentMethod, transactionRef, notes, paymentStatus } = req.body;

    const payment = await prisma.paymentRecord.create({
      data: {
        quotationId,
        amountPaid: parseFloat(amountPaid) || 0,
        paymentMethod: paymentMethod || 'UPI_WHATSAPP',
        transactionRef: transactionRef || null,
        paymentStatus: paymentStatus || 'ADVANCE_PAID',
        notes: notes || null
      },
      include: {
        quotation: { include: { enquiry: true } }
      }
    });

    // If advance paid, move status to DESIGN_PENDING or PRINT_QUEUE
    if (payment.quotation?.enquiryId) {
      await prisma.enquiry.update({
        where: { id: payment.quotation.enquiryId },
        data: { status: 'DESIGN_PENDING' }
      });

      await prisma.activityTimeline.create({
        data: {
          enquiryId: payment.quotation.enquiryId,
          action: `Payment recorded: ₹${payment.amountPaid} via ${payment.paymentMethod}`,
          performedBy: req.admin?.name || 'Admin',
          details: { transactionRef, paymentId: payment.id }
        }
      });
    }

    return res.status(201).json({ success: true, data: payment, message: 'Payment recorded successfully' });
  } catch (error) {
    console.error('Error recording payment:', error);
    return res.status(500).json({ success: false, message: 'Failed to record payment' });
  }
};

// --------------------------------------------------------------------------
// 2. DESIGN APPROVAL & REVISION MANAGEMENT
// --------------------------------------------------------------------------
exports.addDesignRevision = async (req, res) => {
  try {
    const { enquiryId, previewUrls, sourceFileUrl, designerName, feedbackComments } = req.body;

    // Get current version count
    const latestRevision = await prisma.designRevision.findFirst({
      where: { enquiryId },
      orderBy: { versionNumber: 'desc' }
    });

    const versionNumber = (latestRevision?.versionNumber || 0) + 1;

    const revision = await prisma.designRevision.create({
      data: {
        enquiryId,
        versionNumber,
        previewUrls: previewUrls || [],
        sourceFileUrl: sourceFileUrl || null,
        designerName: designerName || req.admin?.name || 'Creative Team',
        status: 'SENT_TO_CUSTOMER',
        feedbackComments: feedbackComments || null
      }
    });

    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: 'DESIGN_APPROVAL' }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Design Revision #${versionNumber} uploaded`,
        performedBy: req.admin?.name || 'Designer',
        details: { revisionId: revision.id, versionNumber }
      }
    });

    return res.status(201).json({ success: true, data: revision, message: 'Design revision uploaded' });
  } catch (error) {
    console.error('Error adding design revision:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload design revision' });
  }
};

exports.approveDesignRevision = async (req, res) => {
  try {
    const { revisionId } = req.params;
    const { approvedByAdmin, feedbackComments } = req.body;

    const revision = await prisma.designRevision.update({
      where: { id: revisionId },
      data: {
        approvedByAdmin: Boolean(approvedByAdmin),
        approvedAt: approvedByAdmin ? new Date() : null,
        status: approvedByAdmin ? 'ADMIN_APPROVED' : 'CUSTOMER_CHANGES_REQUESTED',
        feedbackComments: feedbackComments || undefined
      },
      include: { enquiry: true }
    });

    if (approvedByAdmin) {
      // Advance enquiry to PRINT_QUEUE
      await prisma.enquiry.update({
        where: { id: revision.enquiryId },
        data: { status: 'PRINT_QUEUE' }
      });

      // Ensure a PrintJob record exists
      await prisma.printJob.upsert({
        where: { enquiryId: revision.enquiryId },
        update: { status: 'QUEUED' },
        create: {
          enquiryId: revision.enquiryId,
          status: 'QUEUED',
          totalQuantity: 1000
        }
      });

      await prisma.activityTimeline.create({
        data: {
          enquiryId: revision.enquiryId,
          action: `Design Revision #${revision.versionNumber} approved by Admin. Sent to Print Queue.`,
          performedBy: req.admin?.name || 'Admin'
        }
      });
    }

    return res.json({ success: true, data: revision, message: 'Design revision status updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to approve design revision' });
  }
};

// --------------------------------------------------------------------------
// 3. PRINTING OPERATIONS
// --------------------------------------------------------------------------
exports.updatePrintJob = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { printerName, paperType, plateSetup, totalQuantity, printedQty, status, operatorNotes } = req.body;

    // STRICT BUSINESS RULE:
    // Printing must NOT start until the final design has been explicitly approved by the customer
    // AND required payment conditions have been satisfied.
    if (status === 'RUNNING' || (printedQty && parseInt(printedQty, 10) > 0)) {
      const enquiry = await prisma.enquiry.findUnique({
        where: { id: enquiryId },
        include: {
          items: true,
          designRevisions: { orderBy: { versionNumber: 'desc' }, take: 1 },
          quotations: { include: { payments: true } }
        }
      });

      if (!enquiry) {
        return res.status(404).json({ success: false, message: 'Enquiry not found' });
      }

      // 1. Design Approval Check (for any service involving designing)
      const requiresDesign = enquiry.items.some(it =>
        it.serviceType === 'DESIGN_AND_PRINTING' || it.serviceType === 'ONLY_DESIGNING'
      ) || enquiry.designRevisions.length > 0;

      if (requiresDesign) {
        const latestRev = enquiry.designRevisions[0];
        const isApproved = latestRev && (latestRev.status === 'APPROVED' || latestRev.status === 'ADMIN_APPROVED');
        if (!isApproved) {
          return res.status(400).json({
            success: false,
            message: 'Printing cannot start: Final artwork design has not been explicitly approved by the customer. Please record customer design approval first.'
          });
        }
      }

      // 2. Payment Condition Check (Must have received advance payment if quotation exists)
      const activeQuote = enquiry.quotations.find(q => q.convertedToOrder || q.status === 'ACCEPTED') || enquiry.quotations[0];
      if (activeQuote && activeQuote.advanceAmount > 0) {
        const totalPaid = (activeQuote.payments || []).reduce((acc, p) => acc + (p.amountPaid || 0), 0);
        if (totalPaid <= 0) {
          return res.status(400).json({
            success: false,
            message: 'Printing cannot start: Required advance payment condition has not been satisfied. Please record advance payment before starting the press.'
          });
        }
      }
    }

    const printJob = await prisma.printJob.upsert({
      where: { enquiryId },
      update: {
        printerName: printerName !== undefined ? printerName : undefined,
        paperType: paperType !== undefined ? paperType : undefined,
        plateSetup: plateSetup !== undefined ? plateSetup : undefined,
        totalQuantity: totalQuantity !== undefined ? parseInt(totalQuantity) : undefined,
        printedQty: printedQty !== undefined ? parseInt(printedQty) : undefined,
        status: status || undefined,
        operatorNotes: operatorNotes !== undefined ? operatorNotes : undefined,
        startedAt: status === 'RUNNING' ? new Date() : undefined,
        completedAt: status === 'COMPLETED' ? new Date() : undefined
      },
      create: {
        enquiryId,
        printerName,
        paperType,
        plateSetup,
        totalQuantity: totalQuantity ? parseInt(totalQuantity) : 1000,
        printedQty: printedQty ? parseInt(printedQty) : 0,
        status: status || 'QUEUED',
        operatorNotes
      }
    });

    if (status === 'COMPLETED') {
      await prisma.enquiry.update({
        where: { id: enquiryId },
        data: { status: 'PRINTING_COMPLETED' }
      });
    }

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Print job updated: Status ${printJob.status} (${printJob.printedQty}/${printJob.totalQuantity})`,
        performedBy: req.admin?.name || 'Press Operator'
      }
    });

    return res.json({ success: true, data: printJob, message: 'Print job updated successfully' });
  } catch (error) {
    console.error('Error updating print job:', error);
    return res.status(500).json({ success: false, message: 'Failed to update print job' });
  }
};

// --------------------------------------------------------------------------
// 4. QUALITY CHECKING (QC)
// --------------------------------------------------------------------------
exports.recordQualityCheck = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { colorAccuracy, cuttingAccuracy, finishingQuality, quantityVerified, status, defectNotes } = req.body;

    const qc = await prisma.qualityCheck.upsert({
      where: { enquiryId },
      update: {
        inspectorName: req.admin?.name || 'QC Inspector',
        colorAccuracy: Boolean(colorAccuracy),
        cuttingAccuracy: Boolean(cuttingAccuracy),
        finishingQuality: Boolean(finishingQuality),
        quantityVerified: Boolean(quantityVerified),
        status: status || 'PASSED',
        defectNotes: defectNotes || null,
        inspectedAt: new Date()
      },
      create: {
        enquiryId,
        inspectorName: req.admin?.name || 'QC Inspector',
        colorAccuracy: Boolean(colorAccuracy),
        cuttingAccuracy: Boolean(cuttingAccuracy),
        finishingQuality: Boolean(finishingQuality),
        quantityVerified: Boolean(quantityVerified),
        status: status || 'PASSED',
        defectNotes: defectNotes || null
      }
    });

    const isPassed = status === 'PASSED';
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: isPassed ? 'QC_PASSED' : 'PRINT_QUEUE' }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `QC Inspection: ${qc.status} by ${qc.inspectorName}`,
        performedBy: req.admin?.name || 'QC Inspector',
        details: { defectNotes }
      }
    });

    return res.json({ success: true, data: qc, message: 'Quality check saved' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to save quality check' });
  }
};

// --------------------------------------------------------------------------
// 5. PACKAGING MANAGEMENT
// --------------------------------------------------------------------------
exports.updatePackaging = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { packagingType, boxDimensions, weightKg, totalBoxes, labelGenerated, status, notes } = req.body;

    // STRICT BUSINESS RULE:
    // Only orders that pass quality checking can move to Packaging!
    const qc = await prisma.qualityCheck.findUnique({ where: { enquiryId } });
    if (!qc || qc.status !== 'PASSED') {
      return res.status(400).json({
        success: false,
        message: 'Packaging blocked: Order cannot move to Packaging until Quality Check has been explicitly PASSED by the inspector.'
      });
    }

    const packaging = await prisma.packagingRecord.upsert({
      where: { enquiryId },
      update: {
        packagingType: packagingType || 'Corrugated Box + Bubble Wrap',
        boxDimensions,
        weightKg: weightKg ? parseFloat(weightKg) : null,
        totalBoxes: totalBoxes ? parseInt(totalBoxes) : 1,
        labelGenerated: labelGenerated !== undefined ? Boolean(labelGenerated) : false,
        status: status || 'PACKAGED',
        packagedAt: status === 'PACKAGED' ? new Date() : undefined,
        notes
      },
      create: {
        enquiryId,
        packagingType: packagingType || 'Corrugated Box + Bubble Wrap',
        boxDimensions,
        weightKg: weightKg ? parseFloat(weightKg) : null,
        totalBoxes: totalBoxes ? parseInt(totalBoxes) : 1,
        labelGenerated: labelGenerated !== undefined ? Boolean(labelGenerated) : false,
        status: status || 'PACKAGED',
        notes
      }
    });

    if (status === 'PACKAGED') {
      await prisma.enquiry.update({
        where: { id: enquiryId },
        data: { status: 'READY_TO_DISPATCH' }
      });
    }

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Packaging updated: ${packaging.status} (${packaging.totalBoxes} Box(es))`,
        performedBy: req.admin?.name || 'Packing Team'
      }
    });

    return res.json({ success: true, data: packaging, message: 'Packaging record updated' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update packaging' });
  }
};

// --------------------------------------------------------------------------
// 6. COURIER LOGISTICS & DELIVERY
// --------------------------------------------------------------------------
exports.updateCourierDelivery = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { courierPartner, trackingNumber, trackingUrl, estimatedDelivery, status, recipientAddress } = req.body;

    const courier = await prisma.courierDelivery.upsert({
      where: { enquiryId },
      update: {
        courierPartner: courierPartner || 'Shiprocket',
        trackingNumber: trackingNumber || undefined,
        trackingUrl: trackingUrl || undefined,
        estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : undefined,
        actualDelivery: status === 'DELIVERED' ? new Date() : undefined,
        status: status || 'IN_TRANSIT',
        recipientAddress: recipientAddress || 'Customer Address'
      },
      create: {
        enquiryId,
        courierPartner: courierPartner || 'Shiprocket',
        trackingNumber,
        trackingUrl,
        estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : null,
        status: status || 'LABEL_CREATED',
        recipientAddress: recipientAddress || 'Customer Address'
      }
    });

    if (status === 'IN_TRANSIT') {
      await prisma.enquiry.update({
        where: { id: enquiryId },
        data: { status: 'DISPATCHED' }
      });
    } else if (status === 'DELIVERED') {
      await prisma.enquiry.update({
        where: { id: enquiryId },
        data: { status: 'DELIVERED' }
      });
    }

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Courier status: ${courier.status} via ${courier.courierPartner} (AWB: ${courier.trackingNumber || 'Pending'})`,
        performedBy: req.admin?.name || 'Logistics'
      }
    });

    return res.json({ success: true, data: courier, message: 'Courier delivery updated' });
  } catch (error) {
    console.error('Error updating courier:', error);
    return res.status(500).json({ success: false, message: 'Failed to update courier delivery' });
  }
};
