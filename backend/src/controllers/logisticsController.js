const prisma = require('../config/db');
const {
  SUPPORTED_COURIERS,
  COURIER_STATUS_LABELS,
  generateTrackingUrl,
  buildWhatsAppMessage,
  getWhatsAppUrl
} = require('../services/courierService');

// --------------------------------------------------------------------------
// 1. PACKAGING MANAGEMENT APIS
// --------------------------------------------------------------------------

/**
 * List quality-approved orders ready for packaging or currently in packaging
 */
exports.getPackagingOrders = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Build filter: Must be QC approved OR already have a PackagingRecord
    const where = {
      OR: [
        { qualityCheck: { status: 'PASSED' } },
        { packaging: { isNot: null } }
      ]
    };

    if (search) {
      where.AND = [
        {
          OR: [
            { enquiryNumber: { contains: search, mode: 'insensitive' } },
            { customer: { name: { contains: search, mode: 'insensitive' } } },
            { customer: { phone: { contains: search, mode: 'insensitive' } } },
            { customer: { city: { contains: search, mode: 'insensitive' } } }
          ]
        }
      ];
    }

    if (status && status !== 'ALL') {
      if (!where.AND) where.AND = [];
      if (status === 'READY_FOR_PACKING') {
        // QC is PASSED, but packaging not started or is PENDING
        where.AND.push({
          qualityCheck: { status: 'PASSED' },
          OR: [
            { packaging: null },
            { packaging: { status: 'PENDING' } }
          ]
        });
      } else {
        where.AND.push({
          packaging: { status }
        });
      }
    }

    const [total, enquiries] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { updatedAt: 'desc' },
        include: {
          customer: true,
          items: {
            include: { category: true }
          },
          qualityCheck: true,
          packaging: true,
          courierDelivery: true
        }
      })
    ]);

    // Aggregate statistics
    const [allPassedCount, inPackagingCount, packagedCount] = await Promise.all([
      prisma.qualityCheck.count({ where: { status: 'PASSED' } }),
      prisma.packagingRecord.count({ where: { status: 'IN_PACKAGING' } }),
      prisma.packagingRecord.count({ where: { status: 'PACKAGED' } })
    ]);

    const stats = {
      readyForPacking: Math.max(0, allPassedCount - inPackagingCount - packagedCount),
      inPackaging: inPackagingCount,
      packaged: packagedCount,
      totalOrders: total
    };

    return res.json({
      success: true,
      data: enquiries,
      stats,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching packaging orders:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch packaging orders' });
  }
};

/**
 * Get single order packaging details
 */
exports.getPackagingById = async (req, res) => {
  try {
    const { enquiryId } = req.params;

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: {
        customer: true,
        items: { include: { category: true } },
        qualityCheck: true,
        packaging: true,
        courierDelivery: true
      }
    });

    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return res.json({ success: true, data: enquiry });
  } catch (error) {
    console.error('Error fetching packaging detail:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch packaging details' });
  }
};

/**
 * Mark packaging as Started
 */
exports.startPackaging = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { notes } = req.body;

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
        status: 'IN_PACKAGING',
        startedAt: new Date(),
        notes: notes || undefined
      },
      create: {
        enquiryId,
        packagingType: 'Corrugated Box + Bubble Wrap',
        status: 'IN_PACKAGING',
        startedAt: new Date(),
        notes: notes || null
      }
    });

    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: 'PACKAGING' }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: 'Packaging started by packing team',
        performedBy: req.admin?.name || 'Packaging Department',
        details: { status: 'IN_PACKAGING' }
      }
    });

    return res.json({
      success: true,
      data: packaging,
      message: 'Packaging marked as Started'
    });
  } catch (error) {
    console.error('Error starting packaging:', error);
    return res.status(500).json({ success: false, message: 'Failed to start packaging' });
  }
};

/**
 * Mark packaging as Completed
 */
exports.completePackaging = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      packagingType,
      boxDimensions,
      weightKg,
      totalBoxes = 1,
      packagingImages = [],
      notes
    } = req.body;

    // STRICT BUSINESS RULE:
    // Only orders that pass quality checking can move to Packaging!
    const qc = await prisma.qualityCheck.findUnique({ where: { enquiryId } });
    if (!qc || qc.status !== 'PASSED') {
      return res.status(400).json({
        success: false,
        message: 'Packaging blocked: Order cannot move to Packaging until Quality Check has been explicitly PASSED by the inspector.'
      });
    }

    const now = new Date();
    const packaging = await prisma.packagingRecord.upsert({
      where: { enquiryId },
      update: {
        packagingType: packagingType || 'Corrugated Box + Bubble Wrap',
        boxDimensions: boxDimensions || null,
        weightKg: weightKg ? parseFloat(weightKg) : null,
        totalBoxes: parseInt(totalBoxes) || 1,
        packagingImages: Array.isArray(packagingImages) ? packagingImages : [],
        status: 'PACKAGED',
        packagedAt: now,
        completedAt: now,
        notes: notes || undefined
      },
      create: {
        enquiryId,
        packagingType: packagingType || 'Corrugated Box + Bubble Wrap',
        boxDimensions: boxDimensions || null,
        weightKg: weightKg ? parseFloat(weightKg) : null,
        totalBoxes: parseInt(totalBoxes) || 1,
        packagingImages: Array.isArray(packagingImages) ? packagingImages : [],
        status: 'PACKAGED',
        packagedAt: now,
        completedAt: now,
        notes: notes || null
      }
    });

    // Update enquiry status to READY_TO_DISPATCH
    const enquiry = await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: 'READY_TO_DISPATCH' },
      include: {
        customer: true,
        items: { include: { category: true } }
      }
    });

    // Initialize Courier Delivery record if not already created
    const recipientAddr = [
      enquiry.customer?.address,
      enquiry.customer?.city,
      enquiry.customer?.state,
      enquiry.customer?.pincode
    ].filter(Boolean).join(', ') || 'Customer Address';

    const courier = await prisma.courierDelivery.upsert({
      where: { enquiryId },
      update: {},
      create: {
        enquiryId,
        courierPartner: 'Blue Dart',
        status: 'READY_FOR_DISPATCH',
        recipientAddress: recipientAddr,
        recipientContact: enquiry.customer?.phone || null,
        statusHistory: [
          {
            status: 'READY_FOR_DISPATCH',
            note: 'Packaging completed, consignment ready for courier pickup',
            timestamp: now.toISOString(),
            updatedBy: req.admin?.name || 'Packing Team'
          }
        ]
      }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Packaging completed: ${packaging.totalBoxes} Box(es)${packaging.weightKg ? ` (${packaging.weightKg} kg)` : ''}`,
        performedBy: req.admin?.name || 'Packaging Department',
        details: {
          totalBoxes: packaging.totalBoxes,
          weightKg: packaging.weightKg,
          boxDimensions: packaging.boxDimensions
        }
      }
    });

    // Generate WhatsApp "Ready for Dispatch" message
    const itemsSummary = (enquiry.items || [])
      .map(i => `${i.category?.name || 'Product'} (${i.quantity} pcs)`)
      .join(', ');

    const whatsappText = buildWhatsAppMessage('READY_FOR_DISPATCH', {
      customerName: enquiry.customer?.name,
      enquiryNumber: enquiry.enquiryNumber,
      recipientAddress: recipientAddr,
      totalBoxes: packaging.totalBoxes,
      weightKg: packaging.weightKg,
      itemsSummary
    });

    const whatsappUrl = getWhatsAppUrl(enquiry.customer?.phone, whatsappText);

    return res.json({
      success: true,
      data: packaging,
      courier,
      whatsapp: {
        message: whatsappText,
        url: whatsappUrl
      },
      message: 'Packaging completed! Order moved to Ready for Dispatch.'
    });
  } catch (error) {
    console.error('Error completing packaging:', error);
    return res.status(500).json({ success: false, message: 'Failed to complete packaging' });
  }
};

/**
 * Upload packaging photographs
 */
exports.uploadPackagingPhotos = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { photoUrls } = req.body;

    if (!photoUrls || !Array.isArray(photoUrls) || photoUrls.length === 0) {
      return res.status(400).json({ success: false, message: 'No photo URLs provided' });
    }

    const current = await prisma.packagingRecord.findUnique({
      where: { enquiryId }
    });

    const existingImages = current?.packagingImages || [];
    const updatedImages = [...new Set([...existingImages, ...photoUrls])];

    const updated = await prisma.packagingRecord.upsert({
      where: { enquiryId },
      update: {
        packagingImages: updatedImages
      },
      create: {
        enquiryId,
        packagingType: 'Corrugated Box + Bubble Wrap',
        packagingImages: updatedImages
      }
    });

    return res.json({
      success: true,
      data: updated,
      message: `${photoUrls.length} packaging photo(s) added successfully`
    });
  } catch (error) {
    console.error('Error adding packaging photos:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload packaging photos' });
  }
};


// --------------------------------------------------------------------------
// 2. COURIER LOGISTICS & SHIPMENT APIS
// --------------------------------------------------------------------------

/**
 * List all courier shipments with filters and stats
 */
exports.getCourierShipments = async (req, res) => {
  try {
    const { status, partner, search, page = 1, limit = 10 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const where = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (partner && partner !== 'ALL') {
      where.courierPartner = partner;
    }

    if (search) {
      where.OR = [
        { trackingNumber: { contains: search, mode: 'insensitive' } },
        { enquiry: { enquiryNumber: { contains: search, mode: 'insensitive' } } },
        { enquiry: { customer: { name: { contains: search, mode: 'insensitive' } } } },
        { enquiry: { customer: { phone: { contains: search, mode: 'insensitive' } } } },
        { recipientAddress: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [total, shipments] = await Promise.all([
      prisma.courierDelivery.count({ where }),
      prisma.courierDelivery.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { updatedAt: 'desc' },
        include: {
          enquiry: {
            include: {
              customer: true,
              packaging: true,
              items: { include: { category: true } }
            }
          }
        }
      })
    ]);

    // Aggregate statistics across all shipments
    const [readyCount, bookedCount, shippedCount, inTransitCount, outForDeliveryCount, deliveredCount, failedCount, returnedCount] = await Promise.all([
      prisma.courierDelivery.count({ where: { status: 'READY_FOR_DISPATCH' } }),
      prisma.courierDelivery.count({ where: { status: 'SHIPMENT_BOOKED' } }),
      prisma.courierDelivery.count({ where: { status: 'SHIPPED' } }),
      prisma.courierDelivery.count({ where: { status: 'IN_TRANSIT' } }),
      prisma.courierDelivery.count({ where: { status: 'OUT_FOR_DELIVERY' } }),
      prisma.courierDelivery.count({ where: { status: 'DELIVERED' } }),
      prisma.courierDelivery.count({ where: { status: 'DELIVERY_FAILED' } }),
      prisma.courierDelivery.count({ where: { status: 'RETURNED' } })
    ]);

    const stats = {
      readyForDispatch: readyCount,
      activeShipments: bookedCount + shippedCount + inTransitCount + outForDeliveryCount,
      outForDelivery: outForDeliveryCount,
      delivered: deliveredCount,
      exceptions: failedCount + returnedCount,
      totalShipments: total
    };

    return res.json({
      success: true,
      data: shipments,
      stats,
      supportedCouriers: SUPPORTED_COURIERS,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching courier shipments:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch shipments' });
  }
};

/**
 * Get single shipment details with tracking and WhatsApp links
 */
exports.getCourierById = async (req, res) => {
  try {
    const { enquiryId } = req.params;

    const courier = await prisma.courierDelivery.findUnique({
      where: { enquiryId },
      include: {
        enquiry: {
          include: {
            customer: true,
            packaging: true,
            items: { include: { category: true } }
          }
        }
      }
    });

    if (!courier) {
      return res.status(404).json({ success: false, message: 'Shipment record not found' });
    }

    // Auto-generate tracking link if not stored
    const trackingUrl = courier.trackingUrl || generateTrackingUrl(courier.courierPartner, courier.trackingNumber);

    // Build prefilled WhatsApp messages for all 5 templates
    const customer = courier.enquiry?.customer;
    const itemsSummary = (courier.enquiry?.items || []).map(i => `${i.category?.name} (${i.quantity})`).join(', ');

    const whatsappLinks = {};
    const templates = ['READY_FOR_DISPATCH', 'SHIPPED', 'TRACKING_UPDATE', 'DELIVERY_UPDATE', 'ORDER_DELIVERED'];

    templates.forEach(tpl => {
      const text = buildWhatsAppMessage(tpl, {
        customerName: customer?.name,
        enquiryNumber: courier.enquiry?.enquiryNumber,
        courierPartner: courier.customCourierName || courier.courierPartner,
        trackingNumber: courier.trackingNumber,
        trackingUrl,
        dispatchDate: courier.dispatchedAt ? new Date(courier.dispatchedAt).toLocaleDateString('en-IN') : null,
        expectedDeliveryDate: courier.estimatedDelivery ? new Date(courier.estimatedDelivery).toLocaleDateString('en-IN') : null,
        deliveredAt: courier.actualDelivery ? new Date(courier.actualDelivery).toLocaleString('en-IN') : null,
        status: courier.status,
        recipientAddress: courier.recipientAddress,
        totalBoxes: courier.enquiry?.packaging?.totalBoxes || 1,
        weightKg: courier.enquiry?.packaging?.weightKg,
        itemsSummary,
        statusNote: courier.deliveryNotes
      });

      whatsappLinks[tpl] = {
        message: text,
        url: getWhatsAppUrl(customer?.phone, text)
      };
    });

    return res.json({
      success: true,
      data: {
        ...courier,
        trackingUrl,
        whatsappLinks
      }
    });
  } catch (error) {
    console.error('Error fetching shipment by ID:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch shipment details' });
  }
};

/**
 * Book / Save shipment details
 */
exports.bookShipment = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const {
      courierPartner,
      customCourierName,
      trackingNumber,
      trackingUrl,
      dispatchedAt,
      estimatedDelivery,
      recipientAddress,
      recipientContact
    } = req.body;

    if (!trackingNumber) {
      return res.status(400).json({ success: false, message: 'Tracking number (AWB) is required' });
    }

    const partner = courierPartner || 'Blue Dart';
    const computedTrackingUrl = trackingUrl || generateTrackingUrl(partner, trackingNumber);
    const dispatchDate = dispatchedAt ? new Date(dispatchedAt) : new Date();
    const estDate = estimatedDelivery ? new Date(estimatedDelivery) : null;

    const existing = await prisma.courierDelivery.findUnique({
      where: { enquiryId },
      include: { enquiry: { include: { customer: true } } }
    });

    const statusHistory = Array.isArray(existing?.statusHistory) ? existing.statusHistory : [];
    statusHistory.push({
      status: 'SHIPMENT_BOOKED',
      note: `Shipment booked with ${partner} (AWB: ${trackingNumber})`,
      timestamp: new Date().toISOString(),
      updatedBy: req.admin?.name || 'Logistics Admin'
    });

    const courier = await prisma.courierDelivery.upsert({
      where: { enquiryId },
      update: {
        courierPartner: partner,
        customCourierName: customCourierName || null,
        trackingNumber,
        trackingUrl: computedTrackingUrl,
        dispatchedAt: dispatchDate,
        estimatedDelivery: estDate,
        status: 'SHIPMENT_BOOKED',
        recipientAddress: recipientAddress || undefined,
        recipientContact: recipientContact || undefined,
        statusHistory
      },
      create: {
        enquiryId,
        courierPartner: partner,
        customCourierName: customCourierName || null,
        trackingNumber,
        trackingUrl: computedTrackingUrl,
        dispatchedAt: dispatchDate,
        estimatedDelivery: estDate,
        status: 'SHIPMENT_BOOKED',
        recipientAddress: recipientAddress || 'Customer Address',
        recipientContact: recipientContact || null,
        statusHistory
      },
      include: {
        enquiry: { include: { customer: true } }
      }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Shipment booked via ${partner} (AWB: ${trackingNumber})`,
        performedBy: req.admin?.name || 'Logistics Admin',
        details: {
          courierPartner: partner,
          trackingNumber,
          trackingUrl: computedTrackingUrl,
          estimatedDelivery: estDate
        }
      }
    });

    // Formatted WhatsApp message for Order Shipped
    const customer = courier.enquiry?.customer;
    const whatsappText = buildWhatsAppMessage('SHIPPED', {
      customerName: customer?.name,
      enquiryNumber: courier.enquiry?.enquiryNumber,
      courierPartner: partner,
      trackingNumber,
      trackingUrl: computedTrackingUrl,
      dispatchDate: dispatchDate.toLocaleDateString('en-IN'),
      expectedDeliveryDate: estDate ? estDate.toLocaleDateString('en-IN') : null,
      recipientAddress: courier.recipientAddress
    });

    const whatsappUrl = getWhatsAppUrl(customer?.phone, whatsappText);

    return res.json({
      success: true,
      data: courier,
      whatsapp: {
        message: whatsappText,
        url: whatsappUrl
      },
      message: 'Shipment booked and tracking number saved successfully'
    });
  } catch (error) {
    console.error('Error booking shipment:', error);
    return res.status(500).json({ success: false, message: 'Failed to book shipment' });
  }
};

/**
 * Update shipment status across the 8 statuses
 */
exports.updateShipmentStatus = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { status, note, actualDelivery, estimatedDelivery } = req.body;

    const validStatuses = [
      'READY_FOR_DISPATCH',
      'SHIPMENT_BOOKED',
      'SHIPPED',
      'IN_TRANSIT',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'DELIVERY_FAILED',
      'RETURNED',
      'LABEL_CREATED',
      'PICKED_UP',
      'RTO'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid shipment status. Allowed values: ${validStatuses.join(', ')}`
      });
    }

    const existing = await prisma.courierDelivery.findUnique({
      where: { enquiryId },
      include: { enquiry: { include: { customer: true } } }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Shipment record not found' });
    }

    const now = new Date();
    const updateData = {
      status,
      deliveryNotes: note || existing.deliveryNotes
    };

    if (status === 'SHIPPED' && !existing.dispatchedAt) {
      updateData.dispatchedAt = now;
    }

    if (status === 'DELIVERED') {
      updateData.actualDelivery = actualDelivery ? new Date(actualDelivery) : now;
    }

    if (estimatedDelivery) {
      updateData.estimatedDelivery = new Date(estimatedDelivery);
    }

    // Append to status history
    const statusHistory = Array.isArray(existing.statusHistory) ? existing.statusHistory : [];
    statusHistory.push({
      status,
      note: note || `Status updated to ${COURIER_STATUS_LABELS[status] || status}`,
      timestamp: now.toISOString(),
      updatedBy: req.admin?.name || 'Logistics Admin'
    });
    updateData.statusHistory = statusHistory;

    const courier = await prisma.courierDelivery.update({
      where: { enquiryId },
      data: updateData,
      include: {
        enquiry: { include: { customer: true } }
      }
    });

    // Sync Enquiry status
    if (status === 'SHIPPED' || status === 'IN_TRANSIT') {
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
        action: `Courier status changed to ${COURIER_STATUS_LABELS[status] || status}${note ? `: ${note}` : ''}`,
        performedBy: req.admin?.name || 'Logistics Admin',
        details: { status, note }
      }
    });

    // Select suitable WhatsApp template for this status
    let templateType = 'DELIVERY_UPDATE';
    if (status === 'SHIPPED') templateType = 'SHIPPED';
    else if (status === 'DELIVERED') templateType = 'ORDER_DELIVERED';
    else if (status === 'READY_FOR_DISPATCH') templateType = 'READY_FOR_DISPATCH';

    const customer = courier.enquiry?.customer;
    const whatsappText = buildWhatsAppMessage(templateType, {
      customerName: customer?.name,
      enquiryNumber: courier.enquiry?.enquiryNumber,
      courierPartner: courier.customCourierName || courier.courierPartner,
      trackingNumber: courier.trackingNumber,
      trackingUrl: courier.trackingUrl,
      dispatchDate: courier.dispatchedAt ? new Date(courier.dispatchedAt).toLocaleDateString('en-IN') : null,
      expectedDeliveryDate: courier.estimatedDelivery ? new Date(courier.estimatedDelivery).toLocaleDateString('en-IN') : null,
      deliveredAt: courier.actualDelivery ? new Date(courier.actualDelivery).toLocaleString('en-IN') : null,
      status: courier.status,
      recipientAddress: courier.recipientAddress,
      statusNote: note
    });

    const whatsappUrl = getWhatsAppUrl(customer?.phone, whatsappText);

    return res.json({
      success: true,
      data: courier,
      whatsapp: {
        template: templateType,
        message: whatsappText,
        url: whatsappUrl
      },
      message: `Shipment status updated to ${COURIER_STATUS_LABELS[status] || status}`
    });
  } catch (error) {
    console.error('Error updating shipment status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update shipment status' });
  }
};

/**
 * Record delivery confirmation
 */
exports.confirmDelivery = async (req, res) => {
  try {
    const { enquiryId } = req.params;
    const { actualDelivery, recipientNote } = req.body;

    const existing = await prisma.courierDelivery.findUnique({
      where: { enquiryId },
      include: { enquiry: { include: { customer: true } } }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Shipment record not found' });
    }

    const deliveryTime = actualDelivery ? new Date(actualDelivery) : new Date();
    const statusHistory = Array.isArray(existing.statusHistory) ? existing.statusHistory : [];

    statusHistory.push({
      status: 'DELIVERED',
      note: recipientNote ? `Delivered: ${recipientNote}` : 'Consignment safely delivered to recipient',
      timestamp: deliveryTime.toISOString(),
      updatedBy: req.admin?.name || 'Logistics Admin'
    });

    const courier = await prisma.courierDelivery.update({
      where: { enquiryId },
      data: {
        status: 'DELIVERED',
        actualDelivery: deliveryTime,
        deliveryNotes: recipientNote || existing.deliveryNotes,
        statusHistory
      },
      include: {
        enquiry: { include: { customer: true } }
      }
    });

    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: 'DELIVERED' }
    });

    await prisma.activityTimeline.create({
      data: {
        enquiryId,
        action: `Order successfully delivered${recipientNote ? `: ${recipientNote}` : ''}`,
        performedBy: req.admin?.name || 'Logistics Admin',
        details: { actualDelivery: deliveryTime, recipientNote }
      }
    });

    const customer = courier.enquiry?.customer;
    const whatsappText = buildWhatsAppMessage('ORDER_DELIVERED', {
      customerName: customer?.name,
      enquiryNumber: courier.enquiry?.enquiryNumber,
      courierPartner: courier.customCourierName || courier.courierPartner,
      trackingNumber: courier.trackingNumber,
      deliveredAt: deliveryTime.toLocaleString('en-IN'),
      recipientAddress: courier.recipientAddress
    });

    const whatsappUrl = getWhatsAppUrl(customer?.phone, whatsappText);

    return res.json({
      success: true,
      data: courier,
      whatsapp: {
        message: whatsappText,
        url: whatsappUrl
      },
      message: 'Delivery confirmed and recorded successfully!'
    });
  } catch (error) {
    console.error('Error confirming delivery:', error);
    return res.status(500).json({ success: false, message: 'Failed to record delivery confirmation' });
  }
};

/**
 * Generate on-demand WhatsApp message for customer communication
 */
exports.getWhatsAppMessage = async (req, res) => {
  try {
    const { enquiryId, templateType } = req.params;

    const courier = await prisma.courierDelivery.findUnique({
      where: { enquiryId },
      include: {
        enquiry: {
          include: {
            customer: true,
            packaging: true,
            items: { include: { category: true } }
          }
        }
      }
    });

    if (!courier) {
      return res.status(404).json({ success: false, message: 'Shipment record not found' });
    }

    const customer = courier.enquiry?.customer;
    const itemsSummary = (courier.enquiry?.items || []).map(i => `${i.category?.name} (${i.quantity})`).join(', ');

    const text = buildWhatsAppMessage(templateType, {
      customerName: customer?.name,
      enquiryNumber: courier.enquiry?.enquiryNumber,
      courierPartner: courier.customCourierName || courier.courierPartner,
      trackingNumber: courier.trackingNumber,
      trackingUrl: courier.trackingUrl || generateTrackingUrl(courier.courierPartner, courier.trackingNumber),
      dispatchDate: courier.dispatchedAt ? new Date(courier.dispatchedAt).toLocaleDateString('en-IN') : null,
      expectedDeliveryDate: courier.estimatedDelivery ? new Date(courier.estimatedDelivery).toLocaleDateString('en-IN') : null,
      deliveredAt: courier.actualDelivery ? new Date(courier.actualDelivery).toLocaleString('en-IN') : null,
      status: courier.status,
      recipientAddress: courier.recipientAddress,
      totalBoxes: courier.enquiry?.packaging?.totalBoxes || 1,
      weightKg: courier.enquiry?.packaging?.weightKg,
      itemsSummary,
      statusNote: courier.deliveryNotes
    });

    const url = getWhatsAppUrl(customer?.phone, text);

    return res.json({
      success: true,
      data: {
        template: templateType,
        message: text,
        url
      }
    });
  } catch (error) {
    console.error('Error generating WhatsApp message:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate message' });
  }
};
