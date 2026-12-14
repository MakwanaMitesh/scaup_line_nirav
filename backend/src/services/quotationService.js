/**
 * quotationService.js
 * Business logic and server-side calculation engine for quotations.
 * Ensures all totals, discounts, taxes, and advance calculations are strictly computed on backend.
 */

const prisma = require('../config/db');

/**
 * Generate a sequential, professional Quotation Number (e.g., "QT-2026-1042")
 */
function generateQuotationNumber() {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `QT-${year}-${randomSuffix}`;
}

/**
 * Strictly compute all line item totals, charges, discounts, taxes, and advance payable.
 * NEVER trust frontend totals!
 */
function calculateQuotationFinancials({
  items = [],
  discount = 0,
  taxPercent = 18,
  courierCharges = 0,
  shippingCost = 0,
  advanceAmount = null,
  advancePercent = null
}) {
  const processedItems = [];
  let totalDesignCharges = 0;
  let totalPrintingCharges = 0;
  let totalMaterialCharges = 0;
  let totalFinishingCharges = 0;
  let totalAdditionalCharges = 0;
  let subtotal = 0;

  if (Array.isArray(items) && items.length > 0) {
    items.forEach((item, index) => {
      const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
      const unitPrice = Math.max(0, parseFloat(item.unitPrice) || 0);

      const designCharges = Math.max(0, parseFloat(item.designCharges) || 0);
      const printingCharges = Math.max(0, parseFloat(item.printingCharges) || 0);
      const materialCharges = Math.max(0, parseFloat(item.materialCharges) || 0);
      const finishingCharges = Math.max(0, parseFloat(item.finishingCharges) || 0);
      const additionalCharges = Math.max(0, parseFloat(item.additionalCharges) || 0);

      // Base amount = quantity * unit price
      const baseAmount = Math.round((quantity * unitPrice) * 100) / 100;

      // Line total = base amount + all additional service/finishing charges
      const lineTotal = Math.round((
        baseAmount +
        designCharges +
        printingCharges +
        materialCharges +
        finishingCharges +
        additionalCharges
      ) * 100) / 100;

      totalDesignCharges += designCharges;
      totalPrintingCharges += printingCharges;
      totalMaterialCharges += materialCharges;
      totalFinishingCharges += finishingCharges;
      totalAdditionalCharges += additionalCharges;
      subtotal += lineTotal;

      processedItems.push({
        title: item.title ? item.title.trim() : `Item #${index + 1}`,
        description: item.description ? item.description.trim() : null,
        quantity,
        unitPrice,
        designCharges,
        printingCharges,
        materialCharges,
        finishingCharges,
        additionalCharges,
        lineTotal,
        sortOrder: item.sortOrder !== undefined ? parseInt(item.sortOrder, 10) : index
      });
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;

  // Validate discount (cannot exceed subtotal)
  const numDiscount = Math.min(subtotal, Math.max(0, parseFloat(discount) || 0));
  const roundedDiscount = Math.round(numDiscount * 100) / 100;

  // Taxable amount
  const taxableAmount = Math.max(0, Math.round((subtotal - roundedDiscount) * 100) / 100);

  // GST Calculation
  const numTaxPercent = Math.max(0, parseFloat(taxPercent ?? 18));
  const taxAmount = Math.round((taxableAmount * (numTaxPercent / 100)) * 100) / 100;

  // Courier charges (fallback to shippingCost if provided)
  const finalCourier = Math.max(0, parseFloat(courierCharges ?? shippingCost ?? 0));
  const roundedCourier = Math.round(finalCourier * 100) / 100;

  // Grand Total
  const grandTotal = Math.round((taxableAmount + taxAmount + roundedCourier) * 100) / 100;

  // Advance amount
  let computedAdvance = 0;
  if (advanceAmount !== null && advanceAmount !== undefined && advanceAmount !== '') {
    computedAdvance = Math.min(grandTotal, Math.max(0, parseFloat(advanceAmount) || 0));
  } else if (advancePercent !== null && advancePercent !== undefined) {
    const pct = Math.max(0, Math.min(100, parseFloat(advancePercent) || 50));
    computedAdvance = Math.round((grandTotal * (pct / 100)) * 100) / 100;
  } else {
    // Default 50% advance for custom printing
    computedAdvance = Math.round((grandTotal * 0.5) * 100) / 100;
  }
  computedAdvance = Math.round(computedAdvance * 100) / 100;

  const remainingAmount = Math.max(0, Math.round((grandTotal - computedAdvance) * 100) / 100);

  return {
    items: processedItems,
    designCharges: Math.round(totalDesignCharges * 100) / 100,
    printingCharges: Math.round(totalPrintingCharges * 100) / 100,
    materialCharges: Math.round(totalMaterialCharges * 100) / 100,
    finishingCharges: Math.round(totalFinishingCharges * 100) / 100,
    additionalCharges: Math.round(totalAdditionalCharges * 100) / 100,
    subtotal,
    discount: roundedDiscount,
    taxableAmount,
    taxPercent: numTaxPercent,
    taxAmount,
    courierCharges: roundedCourier,
    shippingCost: roundedCourier,
    grandTotal,
    advanceAmount: computedAdvance,
    remainingAmount
  };
}

/**
 * Format WhatsApp quotation message text with item breakdown, totals, advance, and PDF link
 */
function formatQuotationWhatsAppMessage({ quotation, customer, businessSettings, pdfPublicUrl }) {
  const bName = businessSettings?.businessName || 'SCAUP LINE Printing & Packaging Atelier';
  const cName = customer?.name || customer?.fullName || 'Valued Customer';
  const validUntilStr = quotation.validUntil
    ? new Date(quotation.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '7 days from issue';

  let msg = `✨ *OFFICIAL QUOTATION from ${bName}*\n\n`;
  msg += `Dear *${cName}*,\n`;
  msg += `Thank you for your enquiry. We are pleased to provide the official commercial estimate for your bespoke requirements:\n\n`;
  msg += `📄 *Quotation Number:* #${quotation.quotationNumber}\n`;
  if (quotation.revisionNumber > 1) {
    msg += `🔖 *Revision:* Rev-${quotation.revisionNumber}\n`;
  }
  msg += `📅 *Date:* ${new Date(quotation.quotationDate || quotation.createdAt).toLocaleDateString('en-IN')}\n`;
  msg += `⏳ *Valid Until:* ${validUntilStr}\n\n`;

  msg += `🛒 *ITEMIZED ESTIMATE:*\n`;
  if (quotation.items && quotation.items.length > 0) {
    quotation.items.forEach((item, idx) => {
      msg += `\n*${idx + 1}. ${item.title}*\n`;
      msg += `   • Quantity: ${item.quantity.toLocaleString('en-IN')} units\n`;
      if (item.unitPrice > 0) {
        msg += `   • Rate: ₹${item.unitPrice.toFixed(2)} / unit\n`;
      }
      if (item.designCharges > 0) msg += `   • Design: ₹${item.designCharges.toFixed(2)}\n`;
      if (item.printingCharges > 0) msg += `   • Printing: ₹${item.printingCharges.toFixed(2)}\n`;
      if (item.materialCharges > 0) msg += `   • Material: ₹${item.materialCharges.toFixed(2)}\n`;
      if (item.finishingCharges > 0) msg += `   • Finishing: ₹${item.finishingCharges.toFixed(2)}\n`;
      msg += `   • *Item Total: ₹${item.lineTotal.toFixed(2)}*\n`;
    });
  } else {
    msg += `   • ${quotation.serviceDescription || 'Custom Designing & Printing Job'}\n`;
  }

  msg += `\n─────────────────────\n`;
  msg += `📊 *COMMERCIAL SUMMARY:*\n`;
  msg += `• Subtotal: ₹${quotation.subtotal.toFixed(2)}\n`;
  if (quotation.discount > 0) {
    msg += `• Discount: -₹${quotation.discount.toFixed(2)}\n`;
  }
  if (quotation.taxAmount > 0) {
    msg += `• GST (${quotation.taxPercent}%): ₹${quotation.taxAmount.toFixed(2)}\n`;
  }
  if (quotation.courierCharges > 0) {
    msg += `• Courier & Delivery: ₹${quotation.courierCharges.toFixed(2)}\n`;
  }
  msg += `\n💰 *GRAND TOTAL: ₹${quotation.grandTotal.toFixed(2)}*\n`;
  msg += `💳 *Advance Required (50%): ₹${quotation.advanceAmount.toFixed(2)}*\n`;
  msg += `📦 *Balance on Dispatch: ₹${quotation.remainingAmount.toFixed(2)}*\n`;
  msg += `─────────────────────\n\n`;

  if (pdfPublicUrl) {
    msg += `📥 *Download Official PDF Quotation:*\n${pdfPublicUrl}\n\n`;
  }

  msg += `📝 *Terms:* ${quotation.termsConditions || 'Production starts upon receipt of advance payment and final vector artwork approval.'}\n\n`;
  msg += `Please reply with *"ACCEPT"* or message us here to confirm your order and initiate artwork proofing.`;

  return msg;
}

module.exports = {
  generateQuotationNumber,
  calculateQuotationFinancials,
  formatQuotationWhatsAppMessage
};
