/**
 * COURIER & LOGISTICS SERVICE
 * Supports manual courier entries, carrier-specific AWB tracking URL generation,
 * multi-template WhatsApp notifications, and future Shiprocket API adapter integration.
 */

// Supported standard courier companies in India
const SUPPORTED_COURIERS = [
  { id: 'BLUEDART', name: 'Blue Dart', trackingPattern: 'https://www.bluedart.com/tracking?handler=tnt&action=custrecord&trackNo={AWB}' },
  { id: 'DELHIVERY', name: 'Delhivery', trackingPattern: 'https://www.delhivery.com/track/package/{AWB}' },
  { id: 'DTDC', name: 'DTDC', trackingPattern: 'https://www.dtdc.in/tracking/tracking_results.asp?Ttype=awb_no&strTrackCode={AWB}' },
  { id: 'FEDEX', name: 'FedEx', trackingPattern: 'https://www.fedex.com/fedextrack/?trknbr={AWB}' },
  { id: 'TRACKON', name: 'Trackon', trackingPattern: 'https://trackon.in/tracking?awb={AWB}' },
  { id: 'SHREE_TIRUPATI', name: 'Shree Tirupati Courier', trackingPattern: 'https://www.shreetirupaticourier.net/Frm_DocTrack.aspx?docno={AWB}' },
  { id: 'PROFESSIONAL_COURIERS', name: 'The Professional Couriers', trackingPattern: 'https://www.tpcindia.com/Track.aspx?txtAWBNo={AWB}' },
  { id: 'SPEED_POST', name: 'Speed Post (India Post)', trackingPattern: 'https://www.indiapost.gov.in/_layouts/15/dpt.cpt.harexternal/ettracking.aspx?articleno={AWB}' },
  { id: 'SHIPROCKET', name: 'Shiprocket', trackingPattern: 'https://shiprocket.co/tracking/{AWB}' },
  { id: 'OTHER', name: 'Other / Local Courier', trackingPattern: '' }
];

// Human-friendly status labels
const COURIER_STATUS_LABELS = {
  READY_FOR_DISPATCH: 'Ready for Dispatch',
  SHIPMENT_BOOKED: 'Shipment Booked',
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'In Transit',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  DELIVERY_FAILED: 'Delivery Failed',
  RETURNED: 'Returned / RTO',
  LABEL_CREATED: 'Label Created',
  PICKED_UP: 'Picked Up',
  RTO: 'Returned to Origin'
};

/**
 * Generate a direct tracking URL based on carrier name and AWB number
 */
function generateTrackingUrl(courierPartner, trackingNumber) {
  if (!trackingNumber) return null;
  const cleanAwb = trackingNumber.trim();
  if (!cleanAwb) return null;

  if (!courierPartner) return null;

  const partnerLower = courierPartner.toLowerCase().trim();
  const matched = SUPPORTED_COURIERS.find(c => 
    c.name.toLowerCase() === partnerLower || 
    partnerLower.includes(c.name.toLowerCase()) || 
    c.id.toLowerCase() === partnerLower
  );

  if (matched && matched.trackingPattern) {
    return matched.trackingPattern.replace('{AWB}', encodeURIComponent(cleanAwb));
  }

  return `https://www.google.com/search?q=${encodeURIComponent(courierPartner + ' tracking ' + cleanAwb)}`;
}

/**
 * Normalize phone number for WhatsApp deep links
 */
function normalizePhoneForWhatsApp(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

/**
 * Generate WhatsApp message templates
 */
function buildWhatsAppMessage(templateType, {
  customerName = 'Valued Customer',
  enquiryNumber = '',
  courierPartner = 'Courier Partner',
  trackingNumber = '',
  trackingUrl = '',
  dispatchDate = '',
  expectedDeliveryDate = '',
  deliveredAt = '',
  status = 'SHIPPED',
  recipientAddress = '',
  totalBoxes = 1,
  weightKg = null,
  itemsSummary = '',
  statusNote = ''
}) {
  const statusLabel = COURIER_STATUS_LABELS[status] || status;
  const directLink = trackingUrl || (trackingNumber ? generateTrackingUrl(courierPartner, trackingNumber) : '');

  switch (templateType) {
    case 'READY_FOR_DISPATCH':
      return [
        `Hello ${customerName},`,
        '',
        `Great news! Your print order #${enquiryNumber} has successfully passed our quality inspection and packaging is completed. 📦`,
        '',
        `📋 Order Status: Ready for Dispatch`,
        itemsSummary ? `🏷️ Items: ${itemsSummary}` : null,
        `📦 Consignment: ${totalBoxes} Box(es)${weightKg ? ` (${weightKg} kg)` : ''}`,
        recipientAddress ? `📍 Delivery To: ${recipientAddress}` : null,
        '',
        `Our logistics team is handing over your package to our courier partner. You will receive tracking details once the consignment is picked up.`,
        '',
        `Thank you for choosing SCAUP LINE Designing & Printing!`
      ].filter(Boolean).join('\n');

    case 'SHIPPED':
      return [
        `Hello ${customerName},`,
        '',
        `Your print order #${enquiryNumber} has been dispatched and is on its way to you! 🚚💨`,
        '',
        `📦 Courier Partner: ${courierPartner}`,
        trackingNumber ? `🔢 Tracking / AWB No: ${trackingNumber}` : null,
        directLink ? `🔗 Track Online: ${directLink}` : null,
        dispatchDate ? `📅 Dispatched On: ${dispatchDate}` : null,
        expectedDeliveryDate ? `🎯 Expected Delivery: ${expectedDeliveryDate}` : null,
        recipientAddress ? `📍 Destination: ${recipientAddress}` : null,
        '',
        `You can track your package directly using the link above. Please ensure someone is available at the delivery address to receive the consignment.`,
        '',
        `Best regards,`,
        `SCAUP LINE Designing & Printing`
      ].filter(Boolean).join('\n');

    case 'TRACKING_UPDATE':
      return [
        `Hello ${customerName},`,
        '',
        `Here is the tracking information for your order #${enquiryNumber}:`,
        '',
        `📦 Courier Partner: ${courierPartner}`,
        `🔢 AWB / Tracking No: ${trackingNumber || 'Available shortly'}`,
        directLink ? `🔗 Track Live: ${directLink}` : null,
        expectedDeliveryDate ? `🎯 Expected Delivery: ${expectedDeliveryDate}` : null,
        '',
        `Please feel free to reach out if you have any delivery queries.`,
        '',
        `SCAUP LINE Designing & Printing`
      ].filter(Boolean).join('\n');

    case 'DELIVERY_UPDATE':
      return [
        `Hello ${customerName},`,
        '',
        `Update regarding your shipment for Order #${enquiryNumber}:`,
        '',
        `🚚 Current Status: ${statusLabel}`,
        `📦 Courier Partner: ${courierPartner}${trackingNumber ? ` (AWB: ${trackingNumber})` : ''}`,
        statusNote ? `📝 Note: ${statusNote}` : null,
        recipientAddress ? `📍 Delivery Address: ${recipientAddress}` : null,
        directLink ? `🔗 Track Live: ${directLink}` : null,
        '',
        `Thank you for your patience!`,
        `SCAUP LINE Designing & Printing`
      ].filter(Boolean).join('\n');

    case 'ORDER_DELIVERED':
      return [
        `Hello ${customerName},`,
        '',
        `Your print order #${enquiryNumber} has been successfully delivered! 🎉📦`,
        '',
        deliveredAt ? `📅 Delivered On: ${deliveredAt}` : null,
        `📦 Courier Partner: ${courierPartner}${trackingNumber ? ` (AWB: ${trackingNumber})` : ''}`,
        recipientAddress ? `📍 Delivered At: ${recipientAddress}` : null,
        '',
        `We hope you are satisfied with the print quality and finishing! Please inspect the contents and let us know your valuable feedback.`,
        '',
        `Looking forward to working with you again!`,
        `SCAUP LINE Designing & Printing`
      ].filter(Boolean).join('\n');

    default:
      return `Hello ${customerName}, your order #${enquiryNumber} status is currently: ${statusLabel}.`;
  }
}

/**
 * Generate click-to-chat WhatsApp link
 */
function getWhatsAppUrl(phone, messageText) {
  const normalized = normalizePhoneForWhatsApp(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(messageText)}`;
}

// --------------------------------------------------------------------------
// SHIPROCKET API ADAPTER (ARCHITECTURE READY FOR FUTURE ACTIVATION)
// --------------------------------------------------------------------------
class ShiprocketAdapter {
  constructor(config = {}) {
    this.email = config.email || process.env.SHIPROCKET_EMAIL;
    this.password = config.password || process.env.SHIPROCKET_PASSWORD;
    this.token = null;
    this.tokenExpiry = null;
    this.baseUrl = 'https://apiv2.shiprocket.in/v1/external';
  }

  /**
   * Check if Shiprocket credentials are configured
   */
  isConfigured() {
    return Boolean(this.email && this.password);
  }

  /**
   * Authenticate with Shiprocket API
   */
  async authenticate() {
    if (!this.isConfigured()) {
      return { success: false, message: 'Shiprocket credentials not configured. Manual courier mode active.' };
    }
    // Future implementation:
    // const res = await axios.post(`${this.baseUrl}/auth/login`, { email: this.email, password: this.password });
    // this.token = res.data.token;
    return { success: true, message: 'Shiprocket authentication scaffold ready.' };
  }

  /**
   * Create custom order in Shiprocket
   */
  async createCustomOrder(orderData) {
    if (!this.isConfigured()) {
      return { success: false, message: 'Shiprocket API inactive. Use manual courier entry.' };
    }
    // Future API call to `${this.baseUrl}/orders/create/adhoc`
    return { success: true, orderId: `SR-${Date.now()}` };
  }

  /**
   * Generate AWB for an ad-hoc shipment
   */
  async generateAWB(shipmentId, courierId) {
    if (!this.isConfigured()) {
      return { success: false, message: 'Shiprocket API inactive. Enter manual AWB number.' };
    }
    return { success: true, awb: `AWB${Date.now()}` };
  }

  /**
   * Track shipment via Shiprocket AWB
   */
  async trackAWB(awbCode) {
    return {
      success: true,
      awb: awbCode,
      trackingUrl: `https://shiprocket.co/tracking/${awbCode}`,
      status: 'IN_TRANSIT'
    };
  }
}

const shiprocketAdapter = new ShiprocketAdapter();

module.exports = {
  SUPPORTED_COURIERS,
  COURIER_STATUS_LABELS,
  generateTrackingUrl,
  normalizePhoneForWhatsApp,
  buildWhatsAppMessage,
  getWhatsAppUrl,
  shiprocketAdapter
};
