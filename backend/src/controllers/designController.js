/**
 * designController.js
 * Comprehensive Design Management and Customer Artwork Approval Controller.
 * Handles design version history (v1, v2, v3...), multi-file previews,
 * WhatsApp sharing, customer feedback logging, and approval/rejection workflows.
 */

const prisma = require('../config/db');
const whatsAppService = require('../services/whatsAppService');

// ADMIN: GET /api/admin/designs
// List all orders / enquiries requiring design with filtering and pipeline counts
exports.getOrdersRequiringDesign = async (req, res) => {
  try {
    const {
      search,
      designStatus,
      page = 1,
      limit = 15,
      sortBy = 'createdAt',
      sortDir = 'desc'
    } = req.query;

    const where = {
      // Must either have items requiring design or already have design revisions or designStatus
      OR: [
        { items: { some: { serviceType: { in: ['DESIGN_AND_PRINTING', 'ONLY_DESIGNING'] } } } },
        { designRevisions: { some: {} } },
        { designStatus: { not: 'NOT_STARTED' } }
      ]
    };

    if (designStatus && designStatus !== 'ALL') {
      where.designStatus = designStatus;
    }

    if (search && search.trim()) {
      const q = search.trim();
      const cleanDigits = q.replace(/\D/g, '');
      where.AND = [
        {
          OR: [
            { enquiryNumber: { contains: q, mode: 'insensitive' } },
            { customer: { name: { contains: q, mode: 'insensitive' } } },
            { customer: { companyName: { contains: q, mode: 'insensitive' } } },
            ...(cleanDigits.length >= 4 ? [{ customer: { phone: { contains: cleanDigits } } }] : [])
          ]
        }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 15);
    const skip = (pageNum - 1) * limitNum;

    const [total, enquiries, allDesignEnquiries] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [sortBy]: sortDir.toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          customer: true,
          items: { include: { category: true } },
          quotations: {
            where: { convertedToOrder: true },
            take: 1
          },
          designRevisions: {
            orderBy: { versionNumber: 'desc' },
            take: 1
          },
          _count: {
            select: { designRevisions: true }
          }
        }
      }),
      // Aggregate pipeline statistics
      prisma.enquiry.findMany({
        where: {
          OR: [
            { items: { some: { serviceType: { in: ['DESIGN_AND_PRINTING', 'ONLY_DESIGNING'] } } } },
            { designRevisions: { some: {} } }
          ]
        },
        select: {
          designStatus: true,
          status: true
        }
      })
    ]);

    const stats = {
      totalRequiringDesign: allDesignEnquiries.length,
      notStartedCount: allDesignEnquiries.filter(e => e.designStatus === 'NOT_STARTED').length,
      inProgressCount: allDesignEnquiries.filter(e => e.designStatus === 'IN_PROGRESS').length,
      sentForApprovalCount: allDesignEnquiries.filter(e => e.designStatus === 'SENT_FOR_APPROVAL').length,
      revisionRequestedCount: allDesignEnquiries.filter(e => e.designStatus === 'REVISION_REQUESTED').length,
      approvedCount: allDesignEnquiries.filter(e => e.designStatus === 'APPROVED' || e.designStatus === 'ADMIN_APPROVED').length
    };

    return res.json({
      success: true,
      data: enquiries,
      stats,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching design orders:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve design orders' });
  }
};

// ADMIN: GET /api/admin/designs/:enquiryId
// Full design version history, specifications, customer info, and live WhatsApp sharing link
exports.getEnquiryDesignHistory = async (req, res) => {
  try {
    const { enquiryId } = req.params;

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: {
        customer: true,
        items: { include: { category: true } },
        quotations: { include: { payments: true } },
        designRevisions: {
          orderBy: { versionNumber: 'desc' }
        },
        activityTimeline: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry / Order not found' });
    }

    const latestRevision = enquiry.designRevisions[0] || null;
    const businessSettings = await whatsAppService.getSettings();

    // Generate WhatsApp sharing text for latest design proof
    let whatsappMessage = '';
    let whatsappUrl = '';

    if (latestRevision && enquiry.customer) {
      const bName = businessSettings.businessName || 'SCAUP LINE Printing & Packaging Atelier';
      const cName = enquiry.customer.name || 'Valued Client';
      const previews = (latestRevision.previewUrls || []).join('\n• ');

      whatsappMessage = `🎨 *ARTWORK PROOF FOR APPROVAL - ${bName}*\n\n` +
        `Dear *${cName}*,\n` +
        `Our design studio has prepared *Version ${latestRevision.versionNumber}* of your bespoke artwork for Order #${enquiry.enquiryNumber}.\n\n` +
        `🔍 *Preview Proofs:*\n• ${previews || 'Artwork mockup attached'}\n\n` +
        (latestRevision.internalNotes ? `📝 *Designer Notes:* ${latestRevision.internalNotes}\n\n` : '') +
        `⚡ *Approval Required:*\n` +
        `Please review the design, colors, typography, and spelling carefully. Reply with:\n` +
        `1. *"APPROVED"* to confirm artwork and authorize production plate-making.\n` +
        `2. Or share your exact revision feedback if changes are needed.\n\n` +
        `_Note: Printing will commence only after your explicit artwork approval._`;

      const cleanPhone = enquiry.customer.phone.replace(/\D/g, '');
      const clickUrls = whatsAppService.generateClickToChatUrls(cleanPhone, whatsappMessage);
      whatsappUrl = clickUrls.universalUrl;
    }

    return res.json({
      success: true,
      data: {
        enquiry,
        revisions: enquiry.designRevisions,
        latestRevision,
        whatsappMessage,
        whatsappUrl
      }
    });
  } catch (error) {
    console.error('Error fetching design history:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve design history' });
  }
};

// ADMIN: POST /api/admin/designs/:enquiryId/revisions
// Upload first design or revised design (v1, v2, v3...)
exports.uploadDesignRevision = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      previewUrls = [],
      sourceFileUrl = null,
      fileDetails = null,
      designerName,
      internalNotes,
      status = 'SENT_FOR_APPROVAL'
    } = req.body;

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: { customer: true }
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found' });
    }

    // Determine sequential version number
    const latestRevision = await prisma.designRevision.findFirst({
      where: { enquiryId },
      orderBy: { versionNumber: 'desc' }
    });

    const versionNumber = (latestRevision?.versionNumber || 0) + 1;
    const validStatus = ['IN_PROGRESS', 'SENT_FOR_APPROVAL'].includes(status) ? status : 'SENT_FOR_APPROVAL';

    const revision = await prisma.$transaction(async (tx) => {
      // 1. Create DesignRevision record
      const createdRev = await tx.designRevision.create({
        data: {
          enquiryId,
          versionNumber,
          designerName: designerName || req.admin?.name || 'Lead Designer',
          previewUrls: Array.isArray(previewUrls) ? previewUrls : [previewUrls].filter(Boolean),
          sourceFileUrl: sourceFileUrl || null,
          fileDetails: fileDetails || null,
          status: validStatus,
          sharedAt: validStatus === 'SENT_FOR_APPROVAL' ? new Date() : null,
          internalNotes: internalNotes || null,
          approvedByAdmin: false
        }
      });

      // 2. Update Enquiry overall designStatus
      await tx.enquiry.update({
        where: { id: enquiryId },
        data: {
          designStatus: validStatus,
          status: 'DESIGN_IN_PROGRESS'
        }
      });

      // 3. Log to Activity Timeline
      await tx.activityTimeline.create({
        data: {
          enquiryId,
          action: `Design Version #${versionNumber} uploaded (${validStatus})`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: {
            versionNumber,
            designerName: createdRev.designerName,
            status: validStatus,
            previewsCount: createdRev.previewUrls.length
          }
        }
      });

      return createdRev;
    });

    return res.status(201).json({
      success: true,
      message: `Design Version #${versionNumber} uploaded successfully`,
      data: revision
    });
  } catch (error) {
    console.error('Error uploading design revision:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload design revision' });
  }
};

// ADMIN: POST /api/admin/designs/:revisionId/share-whatsapp
// Record that design was shared via WhatsApp and update status to SENT_FOR_APPROVAL
exports.shareDesignWhatsApp = async (req, res) => {
  try {
    const { revisionId } = req.params;

    const revision = await prisma.designRevision.findUnique({
      where: { id: revisionId },
      include: {
        enquiry: { include: { customer: true } }
      }
    });

    if (!revision) {
      return res.status(404).json({ success: false, message: 'Design revision not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rev = await tx.designRevision.update({
        where: { id: revisionId },
        data: {
          status: 'SENT_FOR_APPROVAL',
          sharedAt: new Date()
        }
      });

      await tx.enquiry.update({
        where: { id: revision.enquiryId },
        data: { designStatus: 'SENT_FOR_APPROVAL' }
      });

      await tx.activityTimeline.create({
        data: {
          enquiryId: revision.enquiryId,
          action: `Design Version #${revision.versionNumber} shared with customer via WhatsApp`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: { revisionId, versionNumber: revision.versionNumber }
        }
      });

      return rev;
    });

    return res.json({
      success: true,
      message: `Design Version #${revision.versionNumber} marked as Shared with Customer`,
      data: updated
    });
  } catch (error) {
    console.error('Error sharing design via WhatsApp:', error);
    return res.status(500).json({ success: false, message: 'Failed to record WhatsApp share' });
  }
};

// ADMIN: POST /api/admin/designs/:revisionId/feedback
// Record customer modification requests (REVISION_REQUESTED)
exports.recordCustomerFeedback = async (req, res) => {
  try {
    const { revisionId } = req.params;
    const { feedback } = req.body;

    if (!feedback || !feedback.trim()) {
      return res.status(400).json({ success: false, message: 'Customer feedback comments are required' });
    }

    const revision = await prisma.designRevision.findUnique({
      where: { id: revisionId },
      include: { enquiry: true }
    });

    if (!revision) {
      return res.status(404).json({ success: false, message: 'Design revision not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rev = await tx.designRevision.update({
        where: { id: revisionId },
        data: {
          status: 'REVISION_REQUESTED',
          customerFeedback: feedback.trim(),
          feedbackComments: feedback.trim()
        }
      });

      await tx.enquiry.update({
        where: { id: revision.enquiryId },
        data: { designStatus: 'REVISION_REQUESTED' }
      });

      await tx.activityTimeline.create({
        data: {
          enquiryId: revision.enquiryId,
          action: `Customer requested revisions on Design Version #${revision.versionNumber}`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: { revisionId, feedback: feedback.trim() }
        }
      });

      return rev;
    });

    return res.json({
      success: true,
      message: 'Customer revision feedback recorded successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error recording customer feedback:', error);
    return res.status(500).json({ success: false, message: 'Failed to record customer feedback' });
  }
};

// ADMIN: POST /api/admin/designs/:revisionId/approve
// Explicitly record customer artwork approval (Authorizes transition to Print Queue)
exports.recordDesignApproval = async (req, res) => {
  try {
    const { revisionId } = req.params;
    const { approvalNotes = 'Customer approved final artwork proof via WhatsApp confirmation' } = req.body;

    const revision = await prisma.designRevision.findUnique({
      where: { id: revisionId },
      include: {
        enquiry: {
          include: { customer: true, items: true, quotations: { include: { payments: true } } }
        }
      }
    });

    if (!revision) {
      return res.status(404).json({ success: false, message: 'Design revision not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // 1. Mark revision as APPROVED
      const rev = await tx.designRevision.update({
        where: { id: revisionId },
        data: {
          status: 'APPROVED',
          approvedByAdmin: true,
          approvedAt: new Date(),
          customerFeedback: approvalNotes
        }
      });

      // 2. Update Enquiry overall designStatus to APPROVED
      await tx.enquiry.update({
        where: { id: revision.enquiryId },
        data: {
          designStatus: 'APPROVED',
          status: 'DESIGN_APPROVED'
        }
      });

      // 3. Ensure PrintJob record exists and is ready for queuing
      const totalQty = revision.enquiry.items.reduce((acc, it) => acc + (it.quantity || 1), 0);
      await tx.printJob.upsert({
        where: { enquiryId: revision.enquiryId },
        create: {
          enquiryId: revision.enquiryId,
          totalQuantity: totalQty,
          status: 'QUEUED',
          operatorNotes: `Authorized for print from approved Design Rev-${revision.versionNumber}`
        },
        update: {
          operatorNotes: `Authorized for print from approved Design Rev-${revision.versionNumber}`
        }
      });

      // 4. Log to timeline
      await tx.activityTimeline.create({
        data: {
          enquiryId: revision.enquiryId,
          action: `Design Version #${revision.versionNumber} EXPLICITLY APPROVED by Customer`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: { revisionId, approvalNotes, approvedAt: new Date().toISOString() }
        }
      });

      return rev;
    });

    return res.json({
      success: true,
      message: `Design Version #${revision.versionNumber} approved! Ready for printing.`,
      data: updated
    });
  } catch (error) {
    console.error('Error approving design revision:', error);
    return res.status(500).json({ success: false, message: 'Failed to record design approval' });
  }
};

// ADMIN: POST /api/admin/designs/:revisionId/reject
// Explicitly reject artwork proof
exports.recordDesignRejection = async (req, res) => {
  try {
    const { revisionId } = req.params;
    const { rejectionReason = 'Customer rejected proposed concept' } = req.body;

    const revision = await prisma.designRevision.findUnique({
      where: { id: revisionId },
      include: { enquiry: true }
    });

    if (!revision) {
      return res.status(404).json({ success: false, message: 'Design revision not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rev = await tx.designRevision.update({
        where: { id: revisionId },
        data: {
          status: 'REJECTED',
          rejectedAt: new Date(),
          customerFeedback: rejectionReason
        }
      });

      await tx.enquiry.update({
        where: { id: revision.enquiryId },
        data: { designStatus: 'REJECTED' }
      });

      await tx.activityTimeline.create({
        data: {
          enquiryId: revision.enquiryId,
          action: `Design Version #${revision.versionNumber} rejected: ${rejectionReason}`,
          performedBy: req.admin?.email || 'Admin Staff',
          details: { revisionId, rejectionReason }
        }
      });

      return rev;
    });

    return res.json({
      success: true,
      message: `Design Version #${revision.versionNumber} marked as REJECTED`,
      data: updated
    });
  } catch (error) {
    console.error('Error rejecting design revision:', error);
    return res.status(500).json({ success: false, message: 'Failed to reject design revision' });
  }
};
