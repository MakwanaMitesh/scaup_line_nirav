/**
 * productionController.js
 * Comprehensive Printing Press Management & Quality Check Inspection Controller.
 * Handles machine scheduling, operator assignment, 5-stage printing lifecycle,
 * and Quality Check pass/fail re-printing workflows with strict Packaging gatekeeping.
 */

const prisma = require('../config/db');

// ============================================================================
// 1. PRINTING MANAGEMENT
// ============================================================================

// ADMIN: GET /api/admin/production/printing
// List all printing production orders with status filtering, search, and metrics
exports.getPrintingJobs = async (req, res) => {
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

    if (search && search.trim()) {
      const q = search.trim();
      const cleanDigits = q.replace(/\D/g, '');
      where.OR = [
        { printerName: { contains: q, mode: 'insensitive' } },
        { assignedOperator: { contains: q, mode: 'insensitive' } },
        { enquiry: { enquiryNumber: { contains: q, mode: 'insensitive' } } },
        { enquiry: { customer: { name: { contains: q, mode: 'insensitive' } } } },
        { enquiry: { customer: { companyName: { contains: q, mode: 'insensitive' } } } },
        ...(cleanDigits.length >= 4 ? [{ enquiry: { customer: { phone: { contains: cleanDigits } } } }] : [])
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 15);
    const skip = (pageNum - 1) * limitNum;

    const [total, printJobs, allPrintJobs] = await Promise.all([
      prisma.printJob.count({ where }),
      prisma.printJob.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [sortBy]: sortDir.toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          enquiry: {
            include: {
              customer: true,
              items: { include: { category: true } },
              designRevisions: {
                where: {
                  OR: [
                    { status: 'APPROVED' },
                    { approvedByAdmin: true }
                  ]
                },
                take: 1
              },
              qualityCheck: true
            }
          }
        }
      }),
      prisma.printJob.findMany({
        select: { status: true, reprintCount: true }
      })
    ]);

    const stats = {
      totalPrintJobs: allPrintJobs.length,
      waitingCount: allPrintJobs.filter(p => p.status === 'WAITING_FOR_PRINTING' || p.status === 'QUEUED').length,
      startedCount: allPrintJobs.filter(p => p.status === 'PRINTING_STARTED').length,
      inProgressCount: allPrintJobs.filter(p => p.status === 'PRINTING_IN_PROGRESS' || p.status === 'RUNNING').length,
      completedCount: allPrintJobs.filter(p => p.status === 'PRINTING_COMPLETED' || p.status === 'COMPLETED').length,
      onHoldCount: allPrintJobs.filter(p => p.status === 'PRINTING_ON_HOLD' || p.status === 'PAUSED').length,
      reprintedCount: allPrintJobs.reduce((acc, p) => acc + (p.reprintCount || 0), 0)
    };

    return res.json({
      success: true,
      data: printJobs,
      stats,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching print jobs:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve printing jobs' });
  }
};

// ADMIN: GET /api/admin/production/printing/:enquiryId
// Detailed print job with approved artwork files, customer specs, and timeline
exports.getPrintJobById = async (req, res) => {
  try {
    const { enquiryId } = req.params;

    const printJob = await prisma.printJob.findUnique({
      where: { enquiryId },
      include: {
        enquiry: {
          include: {
            customer: true,
            items: { include: { category: true } },
            designRevisions: {
              orderBy: { versionNumber: 'desc' }
            },
            quotations: {
              include: { payments: true }
            },
            qualityCheck: true,
            activityTimeline: {
              orderBy: { createdAt: 'desc' }
            }
          }
        }
      }
    });

    if (!printJob) {
      return res.status(404).json({ success: false, message: 'Print job not found' });
    }

    const approvedRevision = (printJob.enquiry?.designRevisions || []).find(r =>
      r.status === 'APPROVED' || r.approvedByAdmin
    ) || printJob.enquiry?.designRevisions?.[0] || null;

    return res.json({
      success: true,
      data: {
        ...printJob,
        approvedRevision
      }
    });
  } catch (error) {
    console.error('Error fetching print job details:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve print job details' });
  }
};

// ADMIN: PUT /api/admin/production/printing/:enquiryId/assign
// Assign machine, press operator, expected completion date, paper, and plate setup
exports.assignPrintJob = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      printerName,
      assignedOperator,
      paperType,
      plateSetup,
      expectedCompletionDate,
      productionNotes,
      totalQuantity,
      status
    } = req.body;

    const printJob = await prisma.printJob.upsert({
      where: { enquiryId },
      update: {
        printerName: printerName || undefined,
        assignedOperator: assignedOperator || undefined,
        paperType: paperType || undefined,
        plateSetup: plateSetup || undefined,
        expectedCompletionDate: expectedCompletionDate ? new Date(expectedCompletionDate) : undefined,
        productionNotes: productionNotes !== undefined ? productionNotes : undefined,
        totalQuantity: totalQuantity ? parseInt(totalQuantity, 10) : undefined,
        status: status || undefined
      },
      create: {
        enquiryId,
        printerName: printerName || 'Heidelberg Speedmaster XL 75 - 4 Color',
        assignedOperator: assignedOperator || 'Chief Pressman',
        paperType: paperType || 'Standard Offset Stock',
        plateSetup: plateSetup || 'Standard CTP Offset Plates',
        expectedCompletionDate: expectedCompletionDate ? new Date(expectedCompletionDate) : null,
        productionNotes: productionNotes || null,
        totalQuantity: totalQuantity ? parseInt(totalQuantity, 10) : 1000,
        status: status || 'WAITING_FOR_PRINTING'
      }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Printing scheduled on machine "${printJob.printerName}" (Operator: ${printJob.assignedOperator})`,
        performedBy: req.admin?.email || 'Production Manager',
        details: {
          printerName: printJob.printerName,
          operator: printJob.assignedOperator,
          expectedDate: printJob.expectedCompletionDate
        }
      }
    });

    return res.json({
      success: true,
      message: 'Print job scheduled and assigned successfully',
      data: printJob
    });
  } catch (error) {
    console.error('Error assigning print job:', error);
    return res.status(500).json({ success: false, message: 'Failed to assign print job' });
  }
};

// ADMIN: PATCH /api/admin/production/printing/:enquiryId/status
// Update printing status across 5 stages, recording start/completion dates and moving to QC
exports.updatePrintStatus = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      status,
      printedQty,
      operatorNotes,
      printerName,
      assignedOperator
    } = req.body;

    const validStatuses = [
      'WAITING_FOR_PRINTING',
      'PRINTING_STARTED',
      'PRINTING_IN_PROGRESS',
      'PRINTING_COMPLETED',
      'PRINTING_ON_HOLD'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid printing status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // STRICT BUSINESS RULE:
    // Printing must NOT start until the final design has been explicitly approved by the customer
    // AND required payment conditions have been satisfied.
    if (['PRINTING_STARTED', 'PRINTING_IN_PROGRESS'].includes(status)) {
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

      // Check Design Approval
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

      // Check Payment Condition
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

    const now = new Date();
    const updateData = {
      status,
      operatorNotes: operatorNotes !== undefined ? operatorNotes : undefined,
      printedQty: printedQty !== undefined ? parseInt(printedQty, 10) : undefined,
      printerName: printerName || undefined,
      assignedOperator: assignedOperator || undefined
    };

    if (status === 'PRINTING_STARTED') {
      updateData.startedAt = now;
    } else if (status === 'PRINTING_COMPLETED') {
      updateData.completedAt = now;
    }

    const updatedJob = await prisma.$transaction(async (tx) => {
      const job = await tx.printJob.upsert({
        where: { enquiryId },
        update: updateData,
        create: {
          enquiryId,
          status,
          startedAt: status === 'PRINTING_STARTED' ? now : null,
          completedAt: status === 'PRINTING_COMPLETED' ? now : null,
          totalQuantity: 1000,
          printedQty: printedQty ? parseInt(printedQty, 10) : 0,
          operatorNotes
        }
      });

      // Update Enquiry Status
      if (status === 'PRINTING_STARTED' || status === 'PRINTING_IN_PROGRESS') {
        await tx.enquiry.update({
          where: { id: enquiryId },
          data: { status: 'PRINT_QUEUE' }
        });
      } else if (status === 'PRINTING_COMPLETED') {
        // Move Enquiry to Quality Check Stage
        await tx.enquiry.update({
          where: { id: enquiryId },
          data: { status: 'QC_IN_PROGRESS' }
        });

        // Initialize QualityCheck record ready for inspector
        await tx.qualityCheck.upsert({
          where: { enquiryId },
          update: { status: 'PENDING' },
          create: {
            enquiryId,
            inspectorName: 'Chief Quality Inspector',
            status: 'PENDING'
          }
        });
      }

      // Log to Activity Timeline
      await tx.activityTimeline.create({
        data: {
          enquiryId,
          action: `Printing status updated to: ${status.replace(/_/g, ' ')}`,
          performedBy: req.admin?.email || 'Press Operator',
          details: { status, printedQty: job.printedQty, notes: operatorNotes }
        }
      });

      return job;
    });

    return res.json({
      success: true,
      message: `Printing status updated to ${status.replace(/_/g, ' ')}`,
      data: updatedJob
    });
  } catch (error) {
    console.error('Error updating print status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update printing status' });
  }
};

// ============================================================================
// 2. QUALITY CHECK MANAGEMENT
// ============================================================================

// ADMIN: GET /api/admin/production/quality
// List orders in Quality Check with status filter and search
exports.getQualityChecks = async (req, res) => {
  try {
    const {
      search,
      status,
      page = 1,
      limit = 15,
      sortBy = 'inspectedAt',
      sortDir = 'desc'
    } = req.query;

    const where = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (search && search.trim()) {
      const q = search.trim();
      const cleanDigits = q.replace(/\D/g, '');
      where.OR = [
        { inspectorName: { contains: q, mode: 'insensitive' } },
        { remarks: { contains: q, mode: 'insensitive' } },
        { enquiry: { enquiryNumber: { contains: q, mode: 'insensitive' } } },
        { enquiry: { customer: { name: { contains: q, mode: 'insensitive' } } } },
        { enquiry: { customer: { companyName: { contains: q, mode: 'insensitive' } } } },
        ...(cleanDigits.length >= 4 ? [{ enquiry: { customer: { phone: { contains: cleanDigits } } } }] : [])
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 15);
    const skip = (pageNum - 1) * limitNum;

    const [total, qualityChecks, allQc] = await Promise.all([
      prisma.qualityCheck.count({ where }),
      prisma.qualityCheck.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [sortBy]: sortDir.toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          enquiry: {
            include: {
              customer: true,
              items: { include: { category: true } },
              printJob: true
            }
          }
        }
      }),
      prisma.qualityCheck.findMany({
        select: { status: true }
      })
    ]);

    const stats = {
      totalInQC: allQc.length,
      pendingCount: allQc.filter(q => q.status === 'PENDING').length,
      passedCount: allQc.filter(q => q.status === 'PASSED').length,
      failedCount: allQc.filter(q => q.status === 'FAILED' || q.status === 'REJECTED_REPRINT').length
    };

    return res.json({
      success: true,
      data: qualityChecks,
      stats,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching quality checks:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve quality checks' });
  }
};

// ADMIN: POST /api/admin/production/quality/:enquiryId/inspect
// Record Quality Check inspection (Pass or Fail with reprinting loop)
exports.recordQualityInspection = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      status, // 'PASSED' or 'FAILED'
      inspectorName = 'Quality Assurance Lead',
      remarks,
      defectNotes,
      qcImages = [],
      colorAccuracy = true,
      cuttingAccuracy = true,
      finishingQuality = true,
      quantityVerified = true,
      reprintReason
    } = req.body;

    if (!['PASSED', 'FAILED', 'REJECTED_REPRINT'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid QC status. Must be PASSED or FAILED.'
      });
    }

    const finalStatus = status === 'FAILED' ? 'FAILED' : (status === 'REJECTED_REPRINT' ? 'FAILED' : 'PASSED');
    const isPassed = finalStatus === 'PASSED';
    const finalRemarks = remarks || defectNotes || (isPassed ? 'Inspection verified: 100% compliant with approved proof' : 'Defect detected during visual inspection');

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update QualityCheck record
      const qc = await tx.qualityCheck.upsert({
        where: { enquiryId },
        update: {
          status: isPassed ? 'PASSED' : 'FAILED',
          inspectorName,
          remarks: finalRemarks,
          defectNotes: !isPassed ? (defectNotes || reprintReason || finalRemarks) : null,
          qcImages: Array.isArray(qcImages) ? qcImages : [qcImages].filter(Boolean),
          colorAccuracy: Boolean(colorAccuracy),
          cuttingAccuracy: Boolean(cuttingAccuracy),
          finishingQuality: Boolean(finishingQuality),
          quantityVerified: Boolean(quantityVerified),
          inspectedAt: new Date(),
          reprintedAt: !isPassed ? new Date() : null,
          reprintReason: !isPassed ? (reprintReason || defectNotes || 'Defect detected, sent back for reprint') : null
        },
        create: {
          enquiryId,
          status: isPassed ? 'PASSED' : 'FAILED',
          inspectorName,
          remarks: finalRemarks,
          defectNotes: !isPassed ? (defectNotes || reprintReason || finalRemarks) : null,
          qcImages: Array.isArray(qcImages) ? qcImages : [qcImages].filter(Boolean),
          colorAccuracy: Boolean(colorAccuracy),
          cuttingAccuracy: Boolean(cuttingAccuracy),
          finishingQuality: Boolean(finishingQuality),
          quantityVerified: Boolean(quantityVerified),
          inspectedAt: new Date(),
          reprintedAt: !isPassed ? new Date() : null,
          reprintReason: !isPassed ? (reprintReason || defectNotes || 'Defect detected, sent back for reprint') : null
        }
      });

      if (isPassed) {
        // Passed: Advance enquiry to QC_PASSED & prepare PackagingRecord
        await tx.enquiry.update({
          where: { id: enquiryId },
          data: { status: 'QC_PASSED' }
        });

        // Initialize Packaging Record
        await tx.packagingRecord.upsert({
          where: { enquiryId },
          update: { status: 'PENDING' },
          create: {
            enquiryId,
            packagingType: 'Protective Moisture-proof Packaging',
            status: 'PENDING'
          }
        });

        await tx.activityTimeline.create({
          data: {
            enquiryId,
            action: `Quality Check PASSED by ${inspectorName}. Approved for Packaging.`,
            performedBy: req.admin?.email || inspectorName,
            details: { remarks: finalRemarks, qcImagesCount: qc.qcImages.length }
          }
        });
      } else {
        // Failed: Send back to Printing Press for reprinting!
        const existingPrintJob = await tx.printJob.findUnique({ where: { enquiryId } });
        const nextReprintCount = (existingPrintJob?.reprintCount || 0) + 1;

        await tx.printJob.update({
          where: { enquiryId },
          data: {
            status: 'WAITING_FOR_PRINTING',
            printedQty: 0,
            reprintCount: nextReprintCount,
            operatorNotes: `[REPRINT #${nextReprintCount}] Reason: ${qc.reprintReason}`
          }
        });

        await tx.enquiry.update({
          where: { id: enquiryId },
          data: { status: 'PRINT_QUEUE' }
        });

        await tx.activityTimeline.create({
          data: {
            enquiryId,
            action: `Quality Check FAILED: ${qc.reprintReason}. Sent back to press for Reprint #${nextReprintCount}`,
            performedBy: req.admin?.email || inspectorName,
            details: { reprintCount: nextReprintCount, reason: qc.reprintReason }
          }
        });
      }

      return qc;
    });

    return res.json({
      success: true,
      message: isPassed
        ? 'Quality check PASSED successfully! Order unlocked for Packaging.'
        : 'Quality check FAILED. Order has been sent back to the printing press for reprinting.',
      data: result
    });
  } catch (error) {
    console.error('Error recording quality inspection:', error);
    return res.status(500).json({ success: false, message: 'Failed to record quality check inspection' });
  }
};
