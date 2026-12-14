// Fallback copy of the Home page content, used only when the content API cannot be
// reached. The real defaults live in backend/src/config/siteContentDefaults.js and
// the admin edits them in Content Management → Home Page.
const HOME_DEFAULTS = {
  "hero": {
    "visible": true,
    "eyebrow": "Bespoke Print & Packaging Atelier",
    "title": "The art of\n*Exquisite*\nprint.",
    "subtitle": "Stationery, invitations and packaging, designed and crafted to be remembered.",
    "primaryButton": "Discover the collection",
    "secondaryButton": "Private consultation",
    "whatsappMessage": "Hello SCAUP LINE, I would like a private consultation about a print project.",
    "mainImage": "",
    "mainCaption": "",
    "mainLink": "",
    "secondImage": "",
    "secondLink": ""
  },
  "ribbon": {
    "visible": true
  },
  "collection": {
    "eyebrow": "The Collection",
    "title": "Crafted for every *occasion*",
    "searchPlaceholder": "Search the collection"
  },
  "philosophy": {
    "visible": true,
    "eyebrow": "Our Philosophy",
    "quote": "“What you hold should feel as *considered* as the idea behind it.”",
    "items": [
      {
        "title": "Design",
        "text": "Art-directed in our own studio, refined until every detail is right."
      },
      {
        "title": "Craft",
        "text": "Fine papers, foils and finishes, printed and checked with care."
      },
      {
        "title": "Delivery",
        "text": "Carefully packed and shipped to you, anywhere in India."
      }
    ]
  },
  "parent": {
    "visible": true,
    "title": "SCAUP LINE",
    "tagline": "Design + Print + Deliver",
    "lead": "SCAUP LINE is a part of",
    "companyName": "Samarpan Design",
    "text": "Explore our parent company's work and creative journey.",
    "buttonText": "Visit Samarpan Design",
    "url": "https://www.samarpandesign.com"
  },
  "cta": {
    "visible": true,
    "eyebrow": "Commissions",
    "title": "Begin your *commission*",
    "text": "Tell us what you have in mind. We will take it from first sketch to final delivery.",
    "primaryButton": "Start a project",
    "primaryLink": "/project-brief",
    "secondaryButton": "WhatsApp consultation",
    "whatsappMessage": "Hello SCAUP LINE, I'm reaching out from your website."
  },
  "footer": {
    "tagline": "Design, print and packaging — made with care."
  }
};

export default HOME_DEFAULTS;
