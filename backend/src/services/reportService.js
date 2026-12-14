/**
 * REPORT SERVICE
 * Provides comprehensive executive business intelligence, financial performance,
 * category breakdowns, monthly trends, and production & delivery matrices
 * using real database calculations and atomic Prisma aggregations.
 */

const prisma = require('../config/db');

class ReportService {
  /**
   * Helper to compute Date Range filter
   */
  getDateRange(datePreset, customStart, customEnd) {
    const now = new Date();
    
    if (customStart || customEnd) {
      const range = {};
      if (customStart) range.gte = new Date(customStart);
      if (customEnd) {
        const end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
        range.lte = end;
      }
      return range;
    }

    switch (datePreset) {
      case 'TODAY': {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        return { gte: start, lte: end };
      }
      case '7_DAYS': {
        const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return { gte: start, lte: now };
      }
      case '30_DAYS': {
        const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return { gte: start, lte: now };
      }
      case 'THIS_MONTH': {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { gte: start, lte: end };
      }
      case 'THIS_YEAR': {
        // Indian Financial Year: April 1 to March 31
        const currentYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const start = new Date(currentYear, 3, 1);
        const end = new Date(currentYear + 1, 2, 31, 23, 59, 59, 999);
        return { gte: start, lte: end };
      }
      case 'ALL':
      default:
        return null;
    }
  }

  /**
   * Executive Analytics and Performance Matrix
   */
  async getExecutiveReport({ datePreset = 'ALL', startDate, endDate, categoryId = 'ALL' }) {
    const dateRange = this.getDateRange(datePreset, startDate, endDate);
    
    // Base enquiry filter
    const enquiryWhere = {};
    if (dateRange) {
      enquiryWhere.createdAt = dateRange;
    }
    if (categoryId && categoryId !== 'ALL') {
      enquiryWhere.items = {
        some: { categoryId }
      };
    }

    // 1. Pipeline & Volume Metrics
    const [
      totalEnquiries,
      convertedEnquiries,
      completedOrders,
      cancelledOrders,
      totalOrders
    ] = await Promise.all([
      prisma.enquiry.count({ where: enquiryWhere }),
      prisma.enquiry.count({
        where: {
          ...enquiryWhere,
          status: 'CONVERTED_TO_ORDER'
        }
      }),
      prisma.enquiry.count({
        where: {
          ...enquiryWhere,
          status: 'DELIVERED'
        }
      }),
      prisma.enquiry.count({
        where: {
          ...enquiryWhere,
          status: 'CANCELLED'
        }
      }),
      prisma.enquiry.count({
        where: {
          ...enquiryWhere,
          status: {
            notIn: [
              'NEW',
              'CONTACTED',
              'REQUIREMENT_DISCUSSION',
              'QUOTATION_PENDING',
              'QUOTATION_SENT',
              'NOT_INTERESTED',
              'CANCELLED'
            ]
          }
        }
      })
    ]);

    const conversionRate = totalEnquiries > 0 
      ? parseFloat(((convertedEnquiries / totalEnquiries) * 100).toFixed(1)) 
      : 0;

    // 2. Financial Aggregates
    const quotationWhere = {};
    if (dateRange) {
      quotationWhere.createdAt = dateRange;
    }
    if (categoryId && categoryId !== 'ALL') {
      quotationWhere.enquiry = {
        items: { some: { categoryId } }
      };
    }

    const allQuotations = await prisma.quotation.findMany({
      where: quotationWhere,
      select: {
        grandTotal: true,
        advanceAmount: true,
        remainingAmount: true,
        convertedToOrder: true,
        status: true,
        payments: {
          select: { amountPaid: true, paymentStatus: true }
        }
      }
    });

    let totalQuotationValue = 0;
    let totalConfirmedOrderValue = 0;
    let totalReceivedPayments = 0;

    allQuotations.forEach(q => {
      totalQuotationValue += q.grandTotal || 0;
      if (q.convertedToOrder || q.status === 'ACCEPTED') {
        totalConfirmedOrderValue += q.grandTotal || 0;
      }
      (q.payments || []).forEach(p => {
        if (p.paymentStatus !== 'FAILED' && p.paymentStatus !== 'REFUNDED') {
          totalReceivedPayments += p.amountPaid || 0;
        }
      });
    });

    const outstandingPayments = Math.max(0, totalConfirmedOrderValue - totalReceivedPayments);

    // 3. Category-Wise Performance Breakdown
    const categories = await prisma.category.findMany({
      where: categoryId && categoryId !== 'ALL' ? { id: categoryId } : {},
      select: { id: true, name: true, slug: true }
    });

    const enquiryItems = await prisma.enquiryItem.findMany({
      where: {
        enquiry: enquiryWhere
      },
      select: {
        categoryId: true,
        quantity: true,
        totalQuotedPrice: true,
        enquiry: {
          select: {
            status: true,
            quotations: {
              select: { grandTotal: true, convertedToOrder: true }
            }
          }
        }
      }
    });

    const categoryMap = {};
    categories.forEach(c => {
      categoryMap[c.id] = {
        categoryId: c.id,
        categoryName: c.name,
        ordersCount: 0,
        totalQuantity: 0,
        revenue: 0
      };
    });

    enquiryItems.forEach(item => {
      if (categoryMap[item.categoryId]) {
        categoryMap[item.categoryId].ordersCount += 1;
        categoryMap[item.categoryId].totalQuantity += item.quantity || 1;
        const confirmedQuote = (item.enquiry?.quotations || []).find(q => q.convertedToOrder);
        if (confirmedQuote) {
          categoryMap[item.categoryId].revenue += confirmedQuote.grandTotal;
        } else if (item.totalQuotedPrice) {
          categoryMap[item.categoryId].revenue += item.totalQuotedPrice;
        }
      }
    });

    const categoryWiseOrders = Object.values(categoryMap)
      .sort((a, b) => b.revenue - a.revenue)
      .map(cat => ({
        ...cat,
        sharePercentage: totalConfirmedOrderValue > 0 
          ? parseFloat(((cat.revenue / totalConfirmedOrderValue) * 100).toFixed(1)) 
          : 0
      }));

    // 4. Monthly Business Performance (Last 12 Months)
    const monthlyPerformance = await this.getMonthlyTrends(categoryId);

    // 5. Printing Production Status Summary
    const printJobWhere = {};
    if (categoryId && categoryId !== 'ALL') {
      printJobWhere.enquiry = {
        items: { some: { categoryId } }
      };
    }

    const [
      waitingPrint,
      startedPrint,
      inProgressPrint,
      completedPrint,
      onHoldPrint
    ] = await Promise.all([
      prisma.printJob.count({ where: { ...printJobWhere, status: 'WAITING_FOR_PRINTING' } }),
      prisma.printJob.count({ where: { ...printJobWhere, status: 'PRINTING_STARTED' } }),
      prisma.printJob.count({ where: { ...printJobWhere, status: 'PRINTING_IN_PROGRESS' } }),
      prisma.printJob.count({ where: { ...printJobWhere, status: 'PRINTING_COMPLETED' } }),
      prisma.printJob.count({ where: { ...printJobWhere, status: 'PRINTING_ON_HOLD' } })
    ]);

    const printingStatusSummary = {
      waiting: waitingPrint,
      started: startedPrint,
      inProgress: inProgressPrint,
      completed: completedPrint,
      onHold: onHoldPrint,
      total: waitingPrint + startedPrint + inProgressPrint + completedPrint + onHoldPrint
    };

    // 6. Courier Delivery Summary (Across all 8 statuses)
    const courierWhere = {};
    if (categoryId && categoryId !== 'ALL') {
      courierWhere.enquiry = {
        items: { some: { categoryId } }
      };
    }

    const [
      readyForDispatch,
      shipmentBooked,
      shipped,
      inTransit,
      outForDelivery,
      delivered,
      deliveryFailed,
      returned
    ] = await Promise.all([
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'READY_FOR_DISPATCH' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'SHIPMENT_BOOKED' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'SHIPPED' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'IN_TRANSIT' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'OUT_FOR_DELIVERY' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'DELIVERED' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'DELIVERY_FAILED' } }),
      prisma.courierDelivery.count({ where: { ...courierWhere, status: 'RETURNED' } })
    ]);

    const courierDeliverySummary = {
      readyForDispatch,
      shipmentBooked,
      shipped,
      inTransit,
      outForDelivery,
      delivered,
      deliveryFailed,
      returned,
      total: readyForDispatch + shipmentBooked + shipped + inTransit + outForDelivery + delivered + deliveryFailed + returned
    };

    return {
      filters: {
        datePreset,
        startDate: startDate || null,
        endDate: endDate || null,
        categoryId
      },
      summary: {
        totalEnquiries,
        convertedEnquiries,
        conversionRate,
        totalOrders,
        completedOrders,
        cancelledOrders
      },
      financials: {
        totalQuotationValue: parseFloat(totalQuotationValue.toFixed(2)),
        totalConfirmedOrderValue: parseFloat(totalConfirmedOrderValue.toFixed(2)),
        receivedPayments: parseFloat(totalReceivedPayments.toFixed(2)),
        outstandingPayments: parseFloat(outstandingPayments.toFixed(2))
      },
      categoryWiseOrders,
      monthlyPerformance,
      printingStatusSummary,
      courierDeliverySummary
    };
  }

  /**
   * Monthly performance trends for the last 12 calendar months
   */
  async getMonthlyTrends(categoryId = 'ALL') {
    const months = [];
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

      months.push({ start, end, label, monthKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` });
    }

    const results = await Promise.all(
      months.map(async m => {
        const where = {
          createdAt: { gte: m.start, lte: m.end }
        };
        if (categoryId && categoryId !== 'ALL') {
          where.items = { some: { categoryId } };
        }

        const [enquiriesCount, completedCount, quotes] = await Promise.all([
          prisma.enquiry.count({ where }),
          prisma.enquiry.count({ where: { ...where, status: 'DELIVERED' } }),
          prisma.quotation.findMany({
            where: {
              createdAt: { gte: m.start, lte: m.end },
              convertedToOrder: true
            },
            select: { grandTotal: true }
          })
        ]);

        const revenue = quotes.reduce((acc, q) => acc + (q.grandTotal || 0), 0);

        return {
          month: m.label,
          monthKey: m.monthKey,
          enquiries: enquiriesCount,
          completedOrders: completedCount,
          revenue: parseFloat(revenue.toFixed(2))
        };
      })
    );

    return results;
  }
}

module.exports = new ReportService();
