/**
 * pdfService.js
 * High-resolution vector PDF generator for Quotations using PDFKit.
 * Creates clean, branded invoices/quotations adhering to commercial print standards.
 */

const fs = require('fs');
const path = require('path');

// Ensure writable quotations directory exists (/tmp on Vercel serverless)
const QUOTATIONS_DIR = process.env.VERCEL
  ? '/tmp/quotations'
  : path.join(__dirname, '../../uploads/quotations');
if (!fs.existsSync(QUOTATIONS_DIR)) {
  fs.mkdirSync(QUOTATIONS_DIR, { recursive: true });
}

function formatMoney(amount, symbol = 'Rs.') {
  const num = Number(amount) || 0;
  return `${symbol} ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatPlainAmount(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Generate a professional branded PDF for a quotation and save to disk
 * Returns { filePath, publicUrl, filename }
 */
async function generateQuotationPDF(quotation, customer, businessSettings = {}) {
  return new Promise((resolve, reject) => {
    try {
      const PDFDocument = require('pdfkit');
      const filename = `${quotation.quotationNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      const filePath = path.join(QUOTATIONS_DIR, filename);
      const publicUrl = `/uploads/quotations/${filename}`;

      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Quotation ${quotation.quotationNumber}`,
          Author: businessSettings.businessName || 'SCAUP LINE Printing & Packaging',
          Subject: 'Commercial Printing & Packaging Estimate'
        }
      });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // Colors & Page Geometry (A4: 595.28 x 841.89 pt, margins: 40pt -> content width: 515.28pt)
      const PAGE_LEFT = 40;
      const PAGE_RIGHT = 555.28;
      const CONTENT_W = 515.28;
      const BRAND_DARK = '#171717';
      const BRAND_ORANGE = '#E76F35';
      const TEXT_MUTED = '#686868';
      const BORDER_LIGHT = '#E5E3DD';
      const BG_LIGHT = '#F7F6F2';

      // Use ASCII-safe currency label because built-in Helvetica lacks the Unicode Rupee glyph (₹)
      const currencyLabel = 'Rs.';

      // 1. TOP ACCENT BAR
      doc.rect(0, 0, 595.28, 6).fill(BRAND_ORANGE);

      // 2. HEADER: LOGO + COMPANY BRANDING (Left) & QUOTATION METADATA (Right)
      const headerTopY = 26;
      const logoDiskPath = path.join(__dirname, '../../uploads/scaup-logo.png');
      const fallbackLogoPath = path.join(__dirname, '../../uploads/scaup-logo.jpg');
      const activeLogo = fs.existsSync(logoDiskPath) ? logoDiskPath : (fs.existsSync(fallbackLogoPath) ? fallbackLogoPath : null);

      if (activeLogo) {
        try {
          doc.image(activeLogo, PAGE_LEFT, headerTopY, { fit: [120, 42] });
        } catch (imgErr) {
          console.error('PDF logo load error:', imgErr);
        }
      }

      // Right Header Block (Single-line title, quotation #, dates — zero overlap)
      doc.fillColor(BRAND_ORANGE)
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('COMMERCIAL QUOTATION', 325, headerTopY + 2, { align: 'right', width: 230 });

      doc.fillColor(BRAND_DARK)
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`#${quotation.quotationNumber}`, 325, headerTopY + 22, { align: 'right', width: 230 });

      const issueDate = new Date(quotation.quotationDate || quotation.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      const validUntil = quotation.validUntil
        ? new Date(quotation.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '7 Days from issue';

      doc.fillColor(TEXT_MUTED)
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Date: ${issueDate}`, 325, headerTopY + 42, { align: 'right', width: 230 });

      doc.text(`Valid Until: ${validUntil}`, 325, headerTopY + 55, { align: 'right', width: 230 });

      if (quotation.revisionNumber > 1) {
        doc.fillColor(BRAND_ORANGE)
          .font('Helvetica-Bold')
          .text(`Revision: Rev-${quotation.revisionNumber}`, 325, headerTopY + 68, { align: 'right', width: 230 });
      }

      // Left Company Details Block (starts cleanly below logo)
      const bName = (businessSettings.businessName || 'SCAUP LINE PRINTING & PACKAGING').toUpperCase();
      const bAddress = businessSettings.businessAddress || 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015';
      const bPhone = businessSettings.contactNumber || businessSettings.whatsappNumber || '+91 93130 58130';
      const bEmail = businessSettings.businessEmail || 'contact@scaupline.in';

      doc.fillColor(BRAND_DARK)
        .font('Helvetica-Bold')
        .fontSize(12.5)
        .text(bName, PAGE_LEFT, headerTopY + 50, { width: 280 });

      doc.fillColor(TEXT_MUTED)
        .font('Helvetica')
        .fontSize(8.5)
        .text('Design  •  Printing  •  Branding  •  Packaging', PAGE_LEFT, headerTopY + 67, { width: 280 });

      doc.fillColor(TEXT_MUTED)
        .font('Helvetica')
        .fontSize(8)
        .text(`${bAddress}\nTel: ${bPhone}  |  Email: ${bEmail}`, PAGE_LEFT, headerTopY + 81, { width: 295, lineGap: 2 });

      let currentY = headerTopY + 114;

      // DIVIDER
      doc.strokeColor(BORDER_LIGHT).lineWidth(1).moveTo(PAGE_LEFT, currentY).lineTo(PAGE_RIGHT, currentY).stroke();
      currentY += 14;

      // 3. BILL TO CUSTOMER & DELIVERY SUMMARY BOX
      const cName = customer?.name || customer?.fullName || quotation.customerSnapshot?.name || 'Valued Customer';
      const cCompany = customer?.companyName || quotation.customerSnapshot?.companyName || '';
      const cPhone = customer?.phone || quotation.customerSnapshot?.phone || '';
      const cEmail = customer?.email || quotation.customerSnapshot?.email || '';
      const cAddress = [
        customer?.address || quotation.customerSnapshot?.address,
        customer?.city || quotation.customerSnapshot?.city,
        customer?.state || quotation.customerSnapshot?.state,
        customer?.pincode || quotation.customerSnapshot?.pincode
      ].filter(Boolean).join(', ');

      const billBoxHeight = 76;
      doc.roundedRect(PAGE_LEFT, currentY, CONTENT_W, billBoxHeight, 5).fillAndStroke(BG_LIGHT, BORDER_LIGHT);

      doc.fillColor(BRAND_ORANGE).font('Helvetica-Bold').fontSize(8.5).text('BILL TO & DELIVERY DETAILS', PAGE_LEFT + 14, currentY + 11);
      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(11).text(cName, PAGE_LEFT + 14, currentY + 25, { width: 250 });

      const contactLineY = cCompany ? currentY + 55 : currentY + 42;
      if (cCompany) {
        doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8.5).text(cCompany, PAGE_LEFT + 14, currentY + 40, { width: 250 });
      }
      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8.5).text(`Phone: ${cPhone || 'N/A'}  |  Email: ${cEmail || 'N/A'}`, PAGE_LEFT + 14, contactLineY, { width: 265 });

      if (cAddress) {
        doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8).text('DELIVERY ADDRESS', 320, currentY + 12);
        doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8.5).text(cAddress, 320, currentY + 25, { width: 220, lineGap: 2 });
      }

      currentY += billBoxHeight + 18;

      // 4. ITEM TABLE HEADER
      const colWidths = {
        idx: 26,
        desc: 225,
        qty: 52,
        unitPrice: 68,
        addons: 72,
        total: 72.28
      };

      doc.roundedRect(PAGE_LEFT, currentY, CONTENT_W, 24, 3).fill(BRAND_DARK);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);

      const xIdx = PAGE_LEFT + 8;
      const xDesc = PAGE_LEFT + colWidths.idx + 4;
      const xQty = PAGE_LEFT + colWidths.idx + colWidths.desc;
      const xUnit = xQty + colWidths.qty;
      const xAddons = xUnit + colWidths.unitPrice;
      const xTotal = xAddons + colWidths.addons;

      doc.text('#', xIdx, currentY + 8);
      doc.text('DESCRIPTION & SPECIFICATIONS', xDesc, currentY + 8);
      doc.text('QTY', xQty, currentY + 8, { align: 'center', width: colWidths.qty });
      doc.text(`RATE (${currencyLabel})`, xUnit, currentY + 8, { align: 'right', width: colWidths.unitPrice });
      doc.text(`CHARGES (${currencyLabel})`, xAddons, currentY + 8, { align: 'right', width: colWidths.addons });
      doc.text(`TOTAL (${currencyLabel})`, xTotal, currentY + 8, { align: 'right', width: colWidths.total - 10 });

      currentY += 24;

      // 5. TABLE ROWS
      const items = quotation.items || [];
      if (items.length === 0) {
        doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(9).text('No line items recorded.', PAGE_LEFT + 10, currentY + 12);
        currentY += 32;
      } else {
        items.forEach((item, index) => {
          const itemAddons =
            (item.designCharges || 0) +
            (item.printingCharges || 0) +
            (item.materialCharges || 0) +
            (item.finishingCharges || 0) +
            (item.additionalCharges || 0);

          const titleText = item.title || 'Printing Service';
          const descText = item.description || '';
          const descHeight = descText ? doc.heightOfString(descText, { width: colWidths.desc - 12 }) : 0;
          const rowHeight = Math.max(30, 20 + descHeight + 6);

          if (index % 2 === 1) {
            doc.rect(PAGE_LEFT, currentY, CONTENT_W, rowHeight).fill('#FAF9F6');
          }

          doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5);
          doc.text(String(index + 1), xIdx, currentY + 8);
          doc.text(titleText, xDesc, currentY + 8, { width: colWidths.desc - 12 });

          if (descText) {
            doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(7.5)
              .text(descText, xDesc, currentY + 20, { width: colWidths.desc - 12 });
          }

          doc.fillColor(BRAND_DARK).font('Helvetica').fontSize(8.5);
          doc.text((item.quantity || 1).toLocaleString('en-IN'), xQty, currentY + 8, { align: 'center', width: colWidths.qty });
          doc.text(formatPlainAmount(item.unitPrice), xUnit, currentY + 8, { align: 'right', width: colWidths.unitPrice });
          doc.text(formatPlainAmount(itemAddons), xAddons, currentY + 8, { align: 'right', width: colWidths.addons });

          doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5);
          doc.text(formatPlainAmount(item.lineTotal), xTotal, currentY + 8, { align: 'right', width: colWidths.total - 10 });

          currentY += rowHeight;
          doc.strokeColor(BORDER_LIGHT).lineWidth(0.5).moveTo(PAGE_LEFT, currentY).lineTo(PAGE_RIGHT, currentY).stroke();
        });
      }

      currentY += 18;

      // 6. TOTALS & COMMERCIAL BREAKDOWN (Right Column)
      const summaryBoxX = 330;
      const summaryBoxW = PAGE_RIGHT - summaryBoxX; // 225.28 -> ends cleanly at PAGE_RIGHT

      const summaryRows = [
        { label: 'Subtotal', value: formatMoney(quotation.subtotal, currencyLabel) }
      ];

      if (quotation.discount > 0) {
        summaryRows.push({ label: 'Discount', value: `- ${formatMoney(quotation.discount, currencyLabel)}`, color: '#DC2626' });
      }

      if (quotation.taxAmount > 0) {
        summaryRows.push({ label: `GST (${quotation.taxPercent}%)`, value: formatMoney(quotation.taxAmount, currencyLabel) });
      }

      if (quotation.courierCharges > 0) {
        summaryRows.push({ label: 'Courier / Shipping', value: formatMoney(quotation.courierCharges, currencyLabel) });
      }

      let summaryY = currentY;
      summaryRows.forEach(row => {
        doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(9).text(row.label, summaryBoxX, summaryY);
        doc.fillColor(row.color || BRAND_DARK).font('Helvetica-Bold').fontSize(9)
          .text(row.value, summaryBoxX, summaryY, { align: 'right', width: summaryBoxW - 10 });
        summaryY += 17;
      });

      // GRAND TOTAL HIGHLIGHTED BOX (properly padded inside PAGE_RIGHT)
      summaryY += 4;
      doc.roundedRect(summaryBoxX - 10, summaryY - 4, summaryBoxW + 10, 30, 5).fill(BRAND_DARK);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(10.5).text('GRAND TOTAL', summaryBoxX, summaryY + 5);
      doc.fillColor(BRAND_ORANGE).font('Helvetica-Bold').fontSize(11)
        .text(formatMoney(quotation.grandTotal, currencyLabel), summaryBoxX, summaryY + 5, { align: 'right', width: summaryBoxW - 10 });

      summaryY += 36;

      // ADVANCE & BALANCE
      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8.5).text('Advance Required (50%)', summaryBoxX, summaryY);
      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5)
        .text(formatMoney(quotation.advanceAmount, currencyLabel), summaryBoxX, summaryY, { align: 'right', width: summaryBoxW - 10 });
      summaryY += 15;

      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8.5).text('Balance on Dispatch', summaryBoxX, summaryY);
      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5)
        .text(formatMoney(quotation.remainingAmount, currencyLabel), summaryBoxX, summaryY, { align: 'right', width: summaryBoxW - 10 });

      // 7. PAYMENT & TERMS (Left Column)
      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5).text('PAYMENT & BANK DETAILS', PAGE_LEFT, currentY);
      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(8).text(
        'Bank: HDFC Bank Ltd  |  A/C: 50200088991122\n' +
        'IFSC: HDFC0001234  |  Branch: Industrial Estate\n' +
        'UPI ID: scaupline@hdfcbank',
        PAGE_LEFT, currentY + 13, { lineGap: 2 }
      );

      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5).text('TERMS & CONDITIONS', PAGE_LEFT, currentY + 58);
      const terms = quotation.termsConditions ||
        '1. 50% advance along with order confirmation; balance prior to courier dispatch.\n' +
        '2. Delivery schedule commences only after client approval of digital / physical proofs.\n' +
        '3. Quoted prices include standard finishing; extra charges apply for design deviations.';
      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(7.5).text(terms, PAGE_LEFT, currentY + 71, { width: 265, lineGap: 2 });

      // 8. FOOTER / AUTHORIZED SIGNATURE
      const footerY = 755;
      doc.strokeColor(BORDER_LIGHT).lineWidth(0.5).moveTo(PAGE_LEFT, footerY).lineTo(PAGE_RIGHT, footerY).stroke();

      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(7.5).text(
        'This is a computer-generated commercial quotation. Valid per quoted terms.',
        PAGE_LEFT, footerY + 12
      );

      doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(8.5)
        .text(`For ${bName}`, 330, footerY + 12, { align: 'right', width: 225.28 });
      doc.fillColor(TEXT_MUTED).font('Helvetica').fontSize(7.5)
        .text('Authorized Signatory', 330, footerY + 32, { align: 'right', width: 225.28 });

      doc.end();

      writeStream.on('finish', () => {
        resolve({ filePath, publicUrl, filename });
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateQuotationPDF,
  QUOTATIONS_DIR
};
