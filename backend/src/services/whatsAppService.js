const prisma = require('../config/db');

class WhatsAppService {
  /**
   * Retrieves or initializes default business and WhatsApp settings from PostgreSQL
   */
  async getSettings() {
    try {
      const setting = await prisma.businessSetting.upsert({
        where: { id: 'default' },
        create: {
          id: 'default',
          businessName: process.env.BUSINESS_NAME || 'SCAUP LINE Printing & Packaging',
          businessLogo: '/uploads/scaup-logo.png',
          businessAddress: 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
          contactNumber: '+91 93130 58130',
          whatsappNumber: (process.env.WHATSAPP_PHONE || '919313058130').replace(/\D/g, ''),
          businessEmail: process.env.BUSINESS_EMAIL || 'contact@scaupline.in',
          businessWebsite: 'https://scaupline.in',
          gstNumber: '24AAACN9876F1Z2',
          legalEntityName: 'SCAUP LINE Creative Print Solutions Private Limited',
          defaultGstPercent: 18,
          socialLinks: {
            instagram: 'https://instagram.com/niravprint',
            facebook: 'https://facebook.com/niravprint',
            linkedin: 'https://linkedin.com/company/niravprint'
          },
          defaultQuotationTerms: '1. 50% advance required before production begins; balance prior to courier dispatch.\n2. Proof approval via WhatsApp is considered final.\n3. Turnaround time: 3-5 business days post artwork approval.',
          currency: 'INR',
          currencySymbol: '₹',
          timezone: 'Asia/Kolkata',
          defaultGreeting: 'Hello, I would like to enquire about your Designing and Printing Services.',
          closingNote: 'Please share the quotation and further process.'
        },
        update: {}
      });
      const envPhone = process.env.WHATSAPP_PHONE ? process.env.WHATSAPP_PHONE.replace(/\D/g, '') : '';
      if (envPhone) {
        setting.whatsappNumber = envPhone;
      }
      return setting;
    } catch (err) {
      console.error('Error reading business settings:', err);
      // Fallback
      return {
        businessName: 'SCAUP LINE Printing & Packaging',
        businessLogo: '/uploads/scaup-logo.png',
        businessAddress: 'Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015',
        contactNumber: '+91 93130 58130',
        whatsappNumber: (process.env.WHATSAPP_PHONE || '919313058130').replace(/\D/g, ''),
        businessEmail: 'contact@scaupline.in',
        businessWebsite: 'https://scaupline.in',
        gstNumber: '24AAACN9876F1Z2',
        legalEntityName: 'SCAUP LINE Creative Print Solutions Private Limited',
        defaultGstPercent: 18,
        currency: 'INR',
        currencySymbol: '₹',
        timezone: 'Asia/Kolkata',
        defaultGreeting: 'Hello, I would like to enquire about your Designing and Printing Services.',
        closingNote: 'Please share the quotation and further process.'
      };
    }
  }

  /**
   * Updates business settings
   */
  async updateSettings(data) {
    const cleanNumber = data.whatsappNumber ? String(data.whatsappNumber).replace(/\D/g, '') : undefined;
    return await prisma.businessSetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        businessName: data.businessName,
        businessLogo: data.businessLogo || null,
        businessAddress: data.businessAddress || null,
        contactNumber: data.contactNumber || null,
        whatsappNumber: cleanNumber || '919876543210',
        businessEmail: data.businessEmail || null,
        businessWebsite: data.businessWebsite || null,
        gstNumber: data.gstNumber || null,
        legalEntityName: data.legalEntityName || null,
        defaultGstPercent: data.defaultGstPercent ? parseFloat(data.defaultGstPercent) : 18,
        socialLinks: data.socialLinks || null,
        defaultQuotationTerms: data.defaultQuotationTerms || null,
        currency: data.currency || 'INR',
        currencySymbol: data.currencySymbol || '₹',
        timezone: data.timezone || 'Asia/Kolkata',
        defaultGreeting: data.defaultGreeting || 'Hello, I would like to enquire about your Designing and Printing Services.',
        enquiryTemplate: data.enquiryTemplate || null,
        closingNote: data.closingNote || 'Please share the quotation and further process.',
        whatsappTemplates: data.whatsappTemplates || null,
        enableCloudApi: Boolean(data.enableCloudApi),
        cloudApiToken: data.cloudApiToken || null,
        cloudApiPhoneNumberId: data.cloudApiPhoneNumberId || null
      },
      update: {
        businessName: data.businessName !== undefined ? data.businessName : undefined,
        businessLogo: data.businessLogo !== undefined ? data.businessLogo : undefined,
        businessAddress: data.businessAddress !== undefined ? data.businessAddress : undefined,
        contactNumber: data.contactNumber !== undefined ? data.contactNumber : undefined,
        whatsappNumber: cleanNumber !== undefined ? cleanNumber : undefined,
        businessEmail: data.businessEmail !== undefined ? data.businessEmail : undefined,
        businessWebsite: data.businessWebsite !== undefined ? data.businessWebsite : undefined,
        gstNumber: data.gstNumber !== undefined ? data.gstNumber : undefined,
        legalEntityName: data.legalEntityName !== undefined ? data.legalEntityName : undefined,
        defaultGstPercent: data.defaultGstPercent !== undefined ? parseFloat(data.defaultGstPercent) : undefined,
        socialLinks: data.socialLinks !== undefined ? data.socialLinks : undefined,
        defaultQuotationTerms: data.defaultQuotationTerms !== undefined ? data.defaultQuotationTerms : undefined,
        currency: data.currency !== undefined ? data.currency : undefined,
        currencySymbol: data.currencySymbol !== undefined ? data.currencySymbol : undefined,
        timezone: data.timezone !== undefined ? data.timezone : undefined,
        defaultGreeting: data.defaultGreeting !== undefined ? data.defaultGreeting : undefined,
        enquiryTemplate: data.enquiryTemplate !== undefined ? data.enquiryTemplate : undefined,
        closingNote: data.closingNote !== undefined ? data.closingNote : undefined,
        whatsappTemplates: data.whatsappTemplates !== undefined ? data.whatsappTemplates : undefined,
        enableCloudApi: data.enableCloudApi !== undefined ? Boolean(data.enableCloudApi) : undefined,
        cloudApiToken: data.cloudApiToken !== undefined ? data.cloudApiToken : undefined,
        cloudApiPhoneNumberId: data.cloudApiPhoneNumberId !== undefined ? data.cloudApiPhoneNumberId : undefined
      }
    });
  }

  /**
   * Formats service type for human reading in message
   */
  formatServiceType(serviceType) {
    switch (serviceType) {
      case 'ONLY_DESIGNING':
        return 'Only Designing';
      case 'ONLY_PRINTING':
        return 'Printing Only';
      case 'DESIGN_AND_PRINTING':
      default:
        return 'Design + Printing';
    }
  }

  /**
   * Generates the prefilled WhatsApp message adhering strictly to the required format:
   *
   * Hello, I would like to enquire about your Designing and Printing Services.
   *
   * Enquiry ID: #ENQ-1001
   *
   * Customer Name: [Customer Name]
   *
   * Selected Services:
   *
   * 1. Visiting Card
   *    - Quantity: 500
   *    - Service: Design + Printing
   *    - Paper Quality: Premium
   *
   * 2. Letterhead
   *    - Quantity: 200
   *    - Service: Printing Only
   *
   * Delivery Location: [Location]
   *
   * Please share the quotation and further process.
   */
  formatEnquiryMessage({ enquiryNumber, customer, items, notes, settings }) {
    const greeting = settings?.defaultGreeting || 'Hello, I would like to enquire about your Designing and Printing Services.';
    const closing = settings?.closingNote || 'Please share the quotation and further process.';

    let msg = `${greeting}\n\n`;
    msg += `Enquiry ID: #${enquiryNumber}\n`;
    msg += `Contact Number: ${customer.phone}\n`;

    const customerDisplay = customer.companyName
      ? `${customer.name} (${customer.companyName})`
      : customer.name;
    if (customerDisplay) {
      msg += `Customer Name: ${customerDisplay}\n`;
    }
    if (customer.email) {
      msg += `Email: ${customer.email}\n`;
    }
    msg += `\nSelected Services:\n\n`;

    items.forEach((item, idx) => {
      const catName = item.category?.name || item.categoryName || 'Custom Service';
      const serviceDisplay = this.formatServiceType(item.serviceType);
      const qty = item.quantity || 1;

      msg += `${idx + 1}. ${catName}\n`;
      msg += `   - Discipline & Scope: ${serviceDisplay}\n`;
      if (qty > 1) {
        msg += `   - Quantity: ${qty}\n`;
      }

      // Extract specific dynamic specifications (only non-empty user-provided answers)
      if (item.formValues) {
        if (Array.isArray(item.formValues._answersSnapshot) && item.formValues._answersSnapshot.length > 0) {
          item.formValues._answersSnapshot.forEach(ans => {
            if (ans.displayValue !== undefined && ans.displayValue !== null && ans.displayValue !== '') {
              msg += `   - ${ans.label}: ${ans.displayValue}\n`;
            }
          });
        } else {
          Object.entries(item.formValues)
            .filter(([k, v]) => !k.startsWith('_') && v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0) && v !== false)
            .forEach(([k, v]) => {
              const label = k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
              const val = Array.isArray(v) ? v.join(', ') : String(v);
              msg += `   - ${label}: ${val}\n`;
            });
        }
      }

      if (item.specifications) {
        msg += `   - Notes / Instructions: ${item.specifications}\n`;
      }

      if (item.attachments && item.attachments.length > 0) {
        msg += `   - Reference Files (${item.attachments.length}): ${item.attachments.map(f => String(f).split('/').pop()).join(', ')}\n`;
      }

      msg += `\n`;
    });

    // Delivery Location (only show if provided)
    const locationParts = [customer.address, customer.city, customer.state, customer.pincode].filter(Boolean);
    if (locationParts.length > 0) {
      msg += `Delivery Location: ${locationParts.join(', ')}\n\n`;
    }

    if (notes && notes.trim()) {
      msg += `Additional Notes: ${notes.trim()}\n\n`;
    }

    msg += `${closing}`;

    return msg.trim();
  }

  /**
   * Generates Universal Click-To-Chat, Desktop Web, and Native Mobile deep links
   */
  generateClickToChatUrls(targetPhone, messageText) {
    const cleanPhone = String(targetPhone).replace(/\D/g, '');
    const encoded = encodeURIComponent(messageText);

    return {
      // 1. Universal Click-to-chat URL (recommended, works on all devices & platforms)
      universalUrl: `https://wa.me/${cleanPhone}?text=${encoded}`,

      // 2. Desktop WhatsApp Web direct link (opens WhatsApp Web directly in browser)
      webUrl: `https://web.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`,

      // 3. Native Mobile Deep-Link Protocol (triggers native iOS/Android WhatsApp app directly)
      mobileAppUrl: `whatsapp://send?phone=${cleanPhone}&text=${encoded}`,

      // API-compatible link
      apiSendUrl: `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`,

      targetPhone: cleanPhone,
      messageText
    };
  }

  /**
   * WhatsApp Business Cloud API Integration Stub
   * Ready for direct official Cloud API message dispatching when enabled by Admin
   */
  async sendViaCloudApi({ toPhone, messageText, templateName = null }) {
    const settings = await this.getSettings();

    if (!settings.enableCloudApi || !settings.cloudApiToken || !settings.cloudApiPhoneNumberId) {
      return {
        dispatched: false,
        reason: 'WhatsApp Cloud API is not enabled or credentials not configured. Using Click-to-Chat fallback.'
      };
    }

    try {
      const endpoint = `https://graph.facebook.com/v18.0/${settings.cloudApiPhoneNumberId}/messages`;
      const cleanToPhone = String(toPhone).replace(/\D/g, '');

      // Payload prepared for Meta Graph API
      const payload = templateName
        ? {
            messaging_product: 'whatsapp',
            to: cleanToPhone,
            type: 'template',
            template: { name: templateName, language: { code: 'en' } }
          }
        : {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanToPhone,
            type: 'text',
            text: { preview_url: false, body: messageText }
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${settings.cloudApiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      return {
        dispatched: res.ok,
        data,
        messageId: data.messages?.[0]?.id || null
      };
    } catch (err) {
      console.error('WhatsApp Cloud API Error:', err);
      return {
        dispatched: false,
        error: err.message
      };
    }
  }
}

module.exports = new WhatsAppService();
