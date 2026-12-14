const prisma = require('../config/db');
const { formatCustomerCode, parseCustomerCode } = require('../utils/customerCode');

// Columns the customer list may be sorted by.
const SORTABLE = ['customerNumber', 'createdAt', 'updatedAt', 'name', 'city', 'companyName'];

// ADMIN: GET /api/admin/customers
// Supports search (customer code, name, phone, email, company, city), filtering,
// sorting and pagination
exports.getAdminCustomers = async (req, res) => {
  try {
    const { search, city, page = 1, limit = 20, sortBy = 'createdAt', sortDir = 'desc' } = req.query;

    const where = {};

    const codeNumber = parseCustomerCode(search);
    if (codeNumber) {
      // A customer code (SCL-0012) finds exactly that customer.
      where.customerNumber = codeNumber;
    } else if (search && search.trim()) {
      const q = search.trim();
      const cleanPhoneDigits = q.replace(/\D/g, '');
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { companyName: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        ...(cleanPhoneDigits.length >= 3 ? [{ phone: { contains: cleanPhoneDigits } }] : [])
      ];
    }

    if (city && city.trim() && city !== 'ALL') {
      where.city = { equals: city.trim(), mode: 'insensitive' };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [SORTABLE.includes(sortBy) ? sortBy : 'createdAt']: String(sortDir).toLowerCase() === 'asc' ? 'asc' : 'desc' },
        include: {
          _count: {
            select: { enquiries: true }
          },
          enquiries: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              enquiryNumber: true,
              status: true,
              createdAt: true
            }
          }
        }
      })
    ]);

    // Format customers with summary metrics
    const enriched = customers.map(c => {
      const cleanPhone = c.phone.replace(/\D/g, '');
      return {
        id: c.id,
        customerNumber: c.customerNumber,
        customerCode: formatCustomerCode(c.customerNumber),
        name: c.name,
        phone: c.phone,
        email: c.email,
        companyName: c.companyName,
        city: c.city,
        state: c.state,
        pincode: c.pincode,
        address: c.address,
        totalEnquiries: c._count.enquiries,
        lastEnquiry: c.enquiries[0] || null,
        whatsappChatUrl: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello ${c.name}, connecting from SCAUP LINE Printing & Packaging.`)}`,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt
      };
    });

    return res.json({
      success: true,
      data: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve customers' });
  }
};

// ADMIN: GET /api/admin/customers/:id
// Returns complete customer profile, all previous enquiries, orders, and communication history
exports.getAdminCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        enquiries: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: {
              include: {
                category: {
                  select: { id: true, name: true, slug: true, coverImage: true }
                }
              }
            },
            quotations: {
              include: { payments: true }
            },
            activityTimeline: {
              orderBy: { createdAt: 'desc' }
            }
          }
        }
      }
    });

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Calculate spend & order history
    let totalSpend = 0;
    let confirmedOrders = 0;
    const allCommunications = [];

    customer.enquiries.forEach(enq => {
      // Collect payments
      enq.quotations.forEach(q => {
        q.payments.forEach(p => {
          totalSpend += p.amountPaid;
        });
      });

      if (['CONVERTED_TO_ORDER', 'PRINT_QUEUE', 'PRINTING_COMPLETED', 'QC_PASSED', 'READY_TO_DISPATCH', 'DISPATCHED', 'DELIVERED'].includes(enq.status)) {
        confirmedOrders += 1;
      }

      // Collect timeline communication events
      if (Array.isArray(enq.activityTimeline)) {
        enq.activityTimeline.forEach(tl => {
          allCommunications.push({
            ...tl,
            enquiryNumber: enq.enquiryNumber,
            enquiryId: enq.id
          });
        });
      }
    });

    // Sort timeline
    allCommunications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const cleanPhone = customer.phone.replace(/\D/g, '');
    const whatsappChatUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello ${customer.name}, connecting from SCAUP LINE Printing & Packaging.`)}`;

    return res.json({
      success: true,
      data: {
        ...customer,
        customerCode: formatCustomerCode(customer.customerNumber),
        totalSpend,
        confirmedOrders,
        whatsappChatUrl,
        communicationHistory: allCommunications
      }
    });
  } catch (error) {
    console.error('Error fetching customer profile:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve customer details' });
  }
};

// ADMIN: PUT /api/admin/customers/:id
// Update customer contact details
exports.updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email, companyName, address, city, state, pincode } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Customer name is required' });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');

    // Check duplicate phone for different customer
    const existing = await prisma.customer.findFirst({
      where: {
        phone: cleanPhone,
        id: { not: id }
      }
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Phone number ${cleanPhone} is already registered to another customer (${existing.name}).`
      });
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        name: name.trim(),
        phone: cleanPhone,
        email: email ? email.trim() : null,
        companyName: companyName ? companyName.trim() : null,
        address: address ? address.trim() : null,
        city: city ? city.trim() : null,
        state: state ? state.trim() : null,
        pincode: pincode ? pincode.trim() : null
      }
    });

    return res.json({
      success: true,
      message: 'Customer contact details updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    return res.status(500).json({ success: false, message: 'Failed to update customer' });
  }
};

// ADMIN: POST /api/admin/customers/:id/notes
// Logs an administrative communication note on the customer's latest active enquiry
exports.addCustomerCommunicationNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note, enquiryId } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({ success: false, message: 'Communication note is required' });
    }

    // Find target enquiry (either specified or latest)
    let targetEnquiryId = enquiryId;
    if (!targetEnquiryId) {
      const latestEnquiry = await prisma.enquiry.findFirst({
        where: { customerId: id },
        orderBy: { createdAt: 'desc' }
      });
      if (!latestEnquiry) {
        return res.status(400).json({ success: false, message: 'Customer has no active enquiry to attach note' });
      }
      targetEnquiryId = latestEnquiry.id;
    }

    const adminEmail = req.admin?.email || 'Admin Staff';

    const timelineEntry = await prisma.activityTimeline.create({
      data: {
        enquiryId: targetEnquiryId,
        action: `Staff Communication: ${note.trim()}`,
        performedBy: adminEmail,
        details: { note: note.trim(), date: new Date().toISOString() }
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Communication note recorded successfully',
      data: timelineEntry
    });
  } catch (error) {
    console.error('Error recording communication note:', error);
    return res.status(500).json({ success: false, message: 'Failed to record communication note' });
  }
};
