const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const initialCategories = [
  {
    name: "Visiting Card",
    slug: "visiting-card",
    tagline: "First impressions that last",
    badge: "Most Popular",
    icon: "CreditCard",
    sortOrder: 1,
    coverImage: "/uploads/categories/visiting-card-1.jpg",
    description: "Premium business cards crafted on matte, velvet, spot UV, embossed, and luxury metallic textured stocks.",
    gallery: [
      "/uploads/categories/visiting-card-1.jpg",
      "/uploads/categories/visiting-card-2.jpg",
      "/uploads/categories/visiting-card-3.jpg"
    ],
    fields: [
      { fieldName: "paper_gsm", label: "Paper GSM / Quality", fieldType: "SELECT", isRequired: false, options: ["350 GSM Art Card", "400 GSM Premium Card", "450 GSM Velvet Soft Touch", "Metallic Texture Card", "Eco Kraft Board"] },
      { fieldName: "finish_type", label: "Lamination / Finish", fieldType: "SELECT", isRequired: false, options: ["Matte Lamination", "Gloss Lamination", "Velvet Touch", "Spot UV", "Gold Foil Stamping", "Embossed"] },
      { fieldName: "corners", label: "Corner Style", fieldType: "SELECT", isRequired: false, options: ["Standard Square Cut", "Rounded Corners (4 corners)", "Custom Die-Cut Shape"] },
      { fieldName: "sides", label: "Printing Sides", fieldType: "SELECT", isRequired: false, options: ["Single Side Full Color", "Double Sided Full Color"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["100 Pcs", "250 Pcs", "500 Pcs", "1000 Pcs", "2000+ Pcs"] }
    ]
  },
  {
    name: "Wedding Card",
    slug: "wedding-card",
    tagline: "Timeless celebration keepsakes",
    badge: "Luxury",
    icon: "Heart",
    sortOrder: 2,
    coverImage: "/uploads/categories/wedding-card-1.jpg",
    description: "Royal royal wedding invitation suites, acrylic engravings, scroll cards, velvet boxes, and wax seals.",
    gallery: [
      "/uploads/categories/wedding-card-1.jpg"
    ],
    fields: [
      { fieldName: "invitation_style", label: "Invitation Suite Style", fieldType: "SELECT", isRequired: false, options: ["Royal Boxed Invitation", "Laser Cut Folded Suite", "Frosted Acrylic Card", "Hardbound Board Invitation", "Eco-Handmade Floral Card"] },
      { fieldName: "inserts_count", label: "Number of Function Inserts", fieldType: "SELECT", isRequired: false, options: ["Single Main Insert", "2 Inserts (Sangeet + Wedding)", "3 Inserts (Haldi + Sangeet + Wedding)", "4+ Inserts with Ribbon Tie"] },
      { fieldName: "embellishments", label: "Embellishments & Accents", fieldType: "MULTI_SELECT", isRequired: false, options: ["Real Wax Seal", "Silk Ribbon Bow", "Gold Foil Hot Stamping", "Velvet Pouch", "Custom Monogram"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["100 Suites", "250 Suites", "500 Suites", "750 Suites", "1000+ Suites"] }
    ]
  },
  {
    name: "Invitation Card",
    slug: "invitation-card",
    tagline: "Memorable announcements for every milestone",
    badge: "Personal & Corporate",
    icon: "Mail",
    sortOrder: 3,
    coverImage: "/uploads/categories/invitation-card-1.jpg",
    description: "Birthday parties, anniversaries, corporate galas, and housewarming party invitations with bespoke envelopes.",
    gallery: [
      "/uploads/categories/invitation-card-1.jpg"
    ],
    fields: [
      { fieldName: "event_type", label: "Event Type", fieldType: "SELECT", isRequired: false, options: ["Corporate Gala / Opening", "Birthday Celebration", "Anniversary", "Baby Shower / Naming", "Housewarming / Pooja"] },
      { fieldName: "card_size", label: "Card Dimensions", fieldType: "SELECT", isRequired: false, options: ["5 x 7 inches (Standard)", "A5 Postcard Style", "Square (6 x 6 inches)", "Bookmark Slim"] },
      { fieldName: "envelope_included", label: "Matching Envelopes", fieldType: "SELECT", isRequired: false, options: ["Yes - Matching Printed Envelopes", "Yes - Metallic Plain Envelopes", "Without Envelopes"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["50 Pcs", "100 Pcs", "250 Pcs", "500 Pcs", "1000 Pcs"] }
    ]
  },
  {
    name: "Pamphlet",
    slug: "pamphlet",
    tagline: "High-reach direct marketing",
    badge: "Mass Distribution",
    icon: "FileText",
    sortOrder: 4,
    coverImage: "/uploads/categories/pamphlet-1.jpg",
    description: "Cost-effective newspaper inserts, event handouts, and local retail distribution prints.",
    gallery: [
      "/uploads/categories/pamphlet-1.jpg",
      "/uploads/categories/pamphlet-2.jpg"
    ],
    fields: [
      { fieldName: "paper_weight", label: "Paper Weight", fieldType: "SELECT", isRequired: false, options: ["70 GSM Maplitho", "90 GSM Art Paper", "130 GSM Gloss Art", "170 GSM Premium Paper"] },
      { fieldName: "size", label: "Pamphlet Size", fieldType: "SELECT", isRequired: false, options: ["A5 Size", "A4 Size", "1/4 Demy Size", "1/8 Demy Size"] },
      { fieldName: "print_sides", label: "Print Format", fieldType: "SELECT", isRequired: false, options: ["Single Sided Print", "Double Sided Print"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["1,000 Pcs", "2,500 Pcs", "5,000 Pcs", "10,000 Pcs", "25,000+ Pcs"] }
    ]
  },
  {
    name: "Brochure",
    slug: "brochure",
    tagline: "Comprehensive corporate storytelling",
    badge: "Corporate",
    icon: "BookOpen",
    sortOrder: 5,
    coverImage: "/uploads/categories/brochure-1.jpg",
    description: "Multi-fold and saddle-stitched company profiles, product line overviews, and property brochures.",
    gallery: [
      "/uploads/categories/brochure-1.jpg",
      "/uploads/categories/brochure-2.jpg"
    ],
    fields: [
      { fieldName: "fold_style", label: "Folding Type", fieldType: "SELECT", isRequired: false, options: ["Bi-Fold (4 Pages)", "Tri-Fold (6 Pages)", "Z-Fold (6 Pages)", "Multi-Page Booklet (Stapled)"] },
      { fieldName: "paper_quality", label: "Paper GSM", fieldType: "SELECT", isRequired: false, options: ["170 GSM Gloss Art", "250 GSM Premium Card", "300 GSM Heavy Card"] },
      { fieldName: "finish", label: "Surface Finish", fieldType: "SELECT", isRequired: false, options: ["Velvet Touch Lamination", "Matte Lamination", "Gloss Finish", "Drip Off Texture"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["250 Pcs", "500 Pcs", "1,000 Pcs", "2,500 Pcs", "5,000+ Pcs"] }
    ]
  },
  {
    name: "Flyer",
    slug: "flyer",
    tagline: "Vibrant high-impact promotional sheets",
    badge: "Trending",
    icon: "Layers",
    sortOrder: 6,
    coverImage: "/uploads/categories/flyer-1.jpg",
    description: "Single-sheet high gloss promotional leaflets for restaurants, clubs, fitness centers, and stores.",
    gallery: ["/uploads/categories/flyer-1.jpg"],
    fields: [
      { fieldName: "flyer_size", label: "Flyer Size", fieldType: "SELECT", isRequired: false, options: ["A5 (5.8 x 8.3 in)", "A6 Postcard (4.1 x 5.8 in)", "DL Slim (3.9 x 8.2 in)", "A4 Standard (8.3 x 11.7 in)"] },
      { fieldName: "gsm_thickness", label: "Paper Weight", fieldType: "SELECT", isRequired: false, options: ["130 GSM Gloss", "170 GSM Premium Art", "250 GSM Cardstock"] },
      { fieldName: "sides", label: "Print Sides", fieldType: "SELECT", isRequired: false, options: ["Single Side Print", "Both Sides Full Color"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["500 Pcs", "1,000 Pcs", "2,500 Pcs", "5,000 Pcs"] }
    ]
  },
  {
    name: "Sticker",
    slug: "sticker",
    tagline: "Die-cut decals & custom branding stickers",
    badge: "Custom Shapes",
    icon: "Sparkles",
    sortOrder: 7,
    coverImage: "/uploads/categories/sticker-1.jpg",
    description: "Waterproof vinyl stickers, kiss-cut sheets, holographic finishes, and transparent logo decals.",
    gallery: ["/uploads/categories/sticker-1.jpg"],
    fields: [
      { fieldName: "sticker_material", label: "Sticker Material", fieldType: "SELECT", isRequired: false, options: ["Waterproof White Vinyl", "Transparent / Clear PVC", "Holographic Rainbow Foil", "Kraft Paper Texture", "Mirror Chrome Silver/Gold"] },
      { fieldName: "cut_style", label: "Cut Type", fieldType: "SELECT", isRequired: false, options: ["Individual Die-Cut (Custom Outline)", "Kiss-Cut Sticker Sheets", "Standard Circle / Square / Oval", "Roll Form (For Dispensers)"] },
      { fieldName: "approx_size", label: "Approximate Dimensions", fieldType: "SELECT", isRequired: false, options: ["1.5 x 1.5 inches", "2 x 2 inches", "3 x 3 inches", "4 x 4 inches", "Custom Size"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["100 Pcs", "250 Pcs", "500 Pcs", "1,000 Pcs", "5,000+ Pcs"] }
    ]
  },
  {
    name: "Label",
    slug: "label",
    tagline: "Industrial, FMCG & Bottle product labels",
    badge: "Roll / Sheet",
    icon: "Tag",
    sortOrder: 8,
    coverImage: "/uploads/categories/label-1.jpg",
    description: "Self-adhesive roll labels for jars, cosmetic tubes, chemical drums, and bakery packaging.",
    gallery: ["/uploads/categories/label-1.jpg"],
    fields: [
      { fieldName: "substrate", label: "Label Substrate", fieldType: "SELECT", isRequired: false, options: ["BoPP Waterproof Film", "Chromo Paper (Economy)", "Silver Metallized Foil", "Textured Wine Paper", "Direct Thermal Label"] },
      { fieldName: "delivery_form", label: "Packaging Format", fieldType: "SELECT", isRequired: false, options: ["Roll Form (Auto-applicator ready)", "Cut Sheet Form (Manual application)"] },
      { fieldName: "finish_protection", label: "Surface Protection", fieldType: "SELECT", isRequired: false, options: ["Gloss UV Varnish", "Matte Scratch-Proof Lamination", "Chemical-Resistant Overcoat"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["500 Labels", "1,000 Labels", "3,000 Labels", "5,000 Labels", "10,000+ Labels"] }
    ]
  },
  {
    name: "Packaging",
    slug: "packaging",
    tagline: "Custom retail, food & e-commerce packaging",
    badge: "Eco & Rigid",
    icon: "Package",
    sortOrder: 9,
    coverImage: "/uploads/categories/packaging-1.jpg",
    description: "Stand-up pouches, food grade takeaway boxes, shopping bags, and corrugated mailer solutions.",
    gallery: ["/uploads/categories/packaging-1.jpg"],
    fields: [
      { fieldName: "packaging_type", label: "Packaging Type", fieldType: "SELECT", isRequired: false, options: ["Paper Carry Bags with Twisted Handle", "Food Grade Takeaway Boxes", "Standup Zip Pouches", "Mailer Sleeves / Envelopes"] },
      { fieldName: "material", label: "Material Board", fieldType: "SELECT", isRequired: false, options: ["Virgin Kraft Paper (Brown)", "White Bleached Kraft", "Duplex Board with Greyback", "SBS Food Grade Board"] },
      { fieldName: "custom_dimensions", label: "Product Dimensions (L x W x H in inches)", fieldType: "TEXT", isRequired: false, placeholder: "e.g. 8 x 5 x 10 inches" },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["500 Pcs", "1,000 Pcs", "2,500 Pcs", "5,000+ Pcs"] }
    ]
  },
  {
    name: "Standee",
    slug: "standee",
    tagline: "Retractable roll-up exhibition stands",
    badge: "Events & Retail",
    icon: "Monitor",
    sortOrder: 10,
    coverImage: "/uploads/categories/standee-1.jpg",
    description: "Sturdy aluminum base roll-up standees with high-resolution Star flex or non-tear satin print.",
    gallery: ["/uploads/categories/standee-1.jpg"],
    fields: [
      { fieldName: "standee_size", label: "Standee Dimensions", fieldType: "SELECT", isRequired: false, options: ["2 x 5 Feet (Compact)", "2.5 x 6 Feet (Standard / Most Popular)", "3 x 6 Feet (Wide Exhibition)", "4 x 6 Feet (Large Format)"] },
      { fieldName: "base_type", label: "Base Hardware Mechanism", fieldType: "SELECT", isRequired: false, options: ["Aluminum Regular Base with Carry Bag", "Luxury Broad Base (Chrome Caps)", "Adjustable X-Banner Stand"] },
      { fieldName: "media_quality", label: "Print Substrate", fieldType: "SELECT", isRequired: false, options: ["Non-Tear Satin Media (No Curl, Matte)", "Star Flex High Brightness", "HD Fabric Canvas"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["1 Standee", "2 Standees", "5 Standees", "10 Standees", "20+ Standees"] }
    ]
  },
  {
    name: "Banner / Hoarding",
    slug: "banner-hoarding",
    tagline: "Large scale outdoor & indoor displays",
    badge: "Heavy Duty",
    icon: "Flag",
    sortOrder: 11,
    coverImage: "/uploads/categories/banner-hoarding-1.jpg",
    description: "Weather-resistant outdoor flex banners, backlit hoardings, and canvas trade show backdrop drapes.",
    gallery: ["/uploads/categories/banner-hoarding-1.jpg"],
    fields: [
      { fieldName: "banner_type", label: "Banner Application", fieldType: "SELECT", isRequired: false, options: ["Frontlit Flex (Standard Outdoor)", "Backlit Flex (Light Box Displays)", "Blockout Vinyl (Double Sided)", "Mesh Banner (Wind Resistant)", "Vinyl with Sunboard Mount"] },
      { fieldName: "dimensions_sqft", label: "Dimensions (Feet Width x Height)", fieldType: "TEXT", isRequired: false, placeholder: "e.g. 10 ft width x 4 ft height (40 sqft)" },
      { fieldName: "edge_finish", label: "Edge Finishing", fieldType: "SELECT", isRequired: false, options: ["Metal Eyelets / Grommets (All 4 sides)", "Rod Pocket Loops (Top & Bottom)", "Clean Hemmed Edges Only"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["1 Piece", "2-5 Pieces", "6-15 Pieces", "Bulk / Multiple Locations"] }
    ]
  },
  {
    name: "Catalogue",
    slug: "catalogue",
    tagline: "Rich multi-page product portfolios",
    badge: "Luxury Book",
    icon: "Book",
    sortOrder: 12,
    coverImage: "/uploads/categories/catalogue-1.jpg",
    description: "Hardbound or wire-o bound full-color catalogues detailing your complete inventory with vivid accuracy.",
    gallery: [
      "/uploads/categories/catalogue-1.jpg",
      "/uploads/categories/catalogue-2.jpg"
    ],
    fields: [
      { fieldName: "page_count", label: "Total Page Count (including cover)", fieldType: "SELECT", isRequired: false, options: ["8 to 16 Pages", "16 to 32 Pages", "32 to 64 Pages", "64+ Pages"] },
      { fieldName: "binding_type", label: "Binding Style", fieldType: "SELECT", isRequired: false, options: ["Center Saddle Stitching (Stapled)", "Perfect Binding (Glued Spine)", "Wire-O Metal Spiral", "Hardcover Board Bound"] },
      { fieldName: "cover_paper", label: "Cover Treatment", fieldType: "SELECT", isRequired: false, options: ["350 GSM Velvet Soft-Touch + Spot UV", "300 GSM Matte Laminated", "Hardcase Mounted Board with Gold Foiling"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["100 Books", "250 Books", "500 Books", "1,000+ Books"] }
    ]
  },
  {
    name: "Menu",
    slug: "menu",
    tagline: "Waterproof, durable cafe & restaurant menus",
    badge: "F&B Specialty",
    icon: "Coffee",
    sortOrder: 13,
    coverImage: "/uploads/categories/menu-1.jpg",
    description: "Spill-proof synthetic PVC menus, leatherette binders, table tent cards, and wooden clipboards.",
    gallery: ["/uploads/categories/menu-1.jpg"],
    fields: [
      { fieldName: "menu_format", label: "Menu Format", fieldType: "SELECT", isRequired: false, options: ["Non-Tear Waterproof PVC Card", "Leatherette / Hardbound Folder Menu", "Tri-Fold Dining Card", "Acrelic Table Tent Card"] },
      { fieldName: "lamination_coating", label: "Spill Protection", fieldType: "SELECT", isRequired: false, options: ["Heavy 250 Micron Thermal Lamination", "Soft-Touch Waterproof Coating", "Washable Matte Surface"] },
      { fieldName: "size", label: "Size Format", fieldType: "SELECT", isRequired: false, options: ["A4 Standard (8.3 x 11.7 in)", "Slim Bar Menu (5 x 11 in)", "A3 Dine-in Placemat"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["10 Pcs", "25 Pcs", "50 Pcs", "100 Pcs", "250+ Pcs"] }
    ]
  },
  {
    name: "Letterhead",
    slug: "letterhead",
    tagline: "Formal corporate brand stationery",
    badge: "Essential",
    icon: "FileCheck",
    sortOrder: 14,
    coverImage: "/uploads/categories/letterhead-1.jpg",
    description: "Printer-safe, smooth executive letterheads compatible with inkjet and laser office printers.",
    gallery: ["/uploads/categories/letterhead-1.jpg"],
    fields: [
      { fieldName: "paper_brand", label: "Paper Selection", fieldType: "SELECT", isRequired: false, options: ["100 GSM Alabaster Royal Executive", "100 GSM Super Fine Bond Paper", "120 GSM Imported Linen Textured", "80 GSM Standard Maplitho"] },
      { fieldName: "printer_compatibility", label: "Usage Compatibility", fieldType: "SELECT", isRequired: false, options: ["Laser & Inkjet Safe Guaranteed", "Standard Office Writing"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["500 Sheets", "1,000 Sheets", "2,000 Sheets", "5,000+ Sheets"] }
    ]
  },
  {
    name: "Envelope",
    slug: "envelope",
    tagline: "Custom branded correspondence envelopes",
    badge: "Corporate & Event",
    icon: "MailCheck",
    sortOrder: 15,
    coverImage: "/uploads/categories/envelope-1.jpg",
    description: "Office business mailing envelopes with peel-and-seal strips, window cuts, and gold foil accents.",
    gallery: ["/uploads/categories/envelope-1.jpg"],
    fields: [
      { fieldName: "envelope_size", label: "Envelope Size", fieldType: "SELECT", isRequired: false, options: ["#10 Business Envelope (4.25 x 9.5 in)", "9 x 4 inches (Official DL)", "A4 Document Size (10 x 12 in)", "5 x 7 inches (Invitation Envelopes)"] },
      { fieldName: "closure_type", label: "Seal Style", fieldType: "SELECT", isRequired: false, options: ["Peel & Seal Self-Adhesive Strip", "Gummed Flap (Moisten to seal)", "Designer Triangle Flap"] },
      { fieldName: "window_option", label: "Window Option", fieldType: "SELECT", isRequired: false, options: ["Solid Face (No Window)", "Transparent Address Window Left"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["500 Pcs", "1,000 Pcs", "2,500 Pcs", "5,000+ Pcs"] }
    ]
  },
  {
    name: "Box Packaging",
    slug: "box-packaging",
    tagline: "Rigid luxury gift & corrugated shipping boxes",
    badge: "Heavy Duty & Luxury",
    icon: "Archive",
    sortOrder: 16,
    coverImage: "/uploads/categories/box-packaging-1.jpg",
    description: "Custom printed rigid boxes with magnetic flaps, e-commerce corrugated mailers, and mono cartons.",
    gallery: ["/uploads/categories/box-packaging-1.jpg"],
    fields: [
      { fieldName: "box_style", label: "Box Construction Type", fieldType: "SELECT", isRequired: false, options: ["Magnetic Closure Luxury Rigid Box", "Top & Bottom Lid Luxury Box", "Corrugated E-Commerce Mailer Box", "Folding Mono-Carton (Product Box)", "Drawer / Matchbox Style"] },
      { fieldName: "box_measurements", label: "Interior Box Dimensions (L x W x H in inches)", fieldType: "TEXT", isRequired: false, placeholder: "e.g. 10 x 8 x 3 inches" },
      { fieldName: "internal_cushioning", label: "Internal Insert / Tray", fieldType: "SELECT", isRequired: false, options: ["Custom EVA Foam Cutout with Velvet", "Molded Paper Pulp Tray", "Cardboard Compartment Dividers", "No Insert Required"] },
      { fieldName: "quantity", label: "Quantity", fieldType: "SELECT", isRequired: false, options: ["250 Boxes", "500 Boxes", "1,000 Boxes", "2,500+ Boxes"] }
    ]
  },
  {
    name: "Digital Invitation",
    slug: "digital-invitation",
    tagline: "Animated MP4 video invites & interactive RSVP cards",
    badge: "Zero Waste / Fast",
    icon: "Smartphone",
    sortOrder: 17,
    coverImage: "/uploads/categories/digital-invitation-1.png",
    description: "Ready-to-share WhatsApp video invites, animated typography with custom audio tracks, and PDF cards.",
    gallery: ["/uploads/categories/digital-invitation-1.png"],
    fields: [
      { fieldName: "digital_format", label: "Delivery Media Type", fieldType: "SELECT", isRequired: false, options: ["HD 1080p Video Invite with Music (.mp4)", "Multi-Page PDF with Clickable Google Maps Link", "GIF Motion Graphic Teaser", "Interactive Mobile Web Page RSVP"] },
      { fieldName: "duration_music", label: "Video Duration & Music", fieldType: "SELECT", isRequired: false, options: ["30-45 Seconds (1 Song Clip)", "60-90 Seconds Extended (Multi-Event Story)", "Customer Custom Audio Track"] },
      { fieldName: "turnaround_time", label: "Expected Delivery Speed", fieldType: "SELECT", isRequired: false, options: ["Express 24-Hour Delivery", "Standard 48-72 Hours Delivery"] }
    ]
  },
  {
    name: "Custom Design",
    slug: "custom-design",
    tagline: "End-to-end bespoke visual branding & illustration",
    badge: "Creative Studio",
    icon: "Palette",
    sortOrder: 18,
    coverImage: "/uploads/categories/custom-design-1.jpg",
    description: "Complete brand identity systems, custom illustrations, packaging die-lines, and vector redraws.",
    gallery: [
      "/uploads/categories/custom-design-1.jpg",
      "/uploads/categories/custom-design-2.jpg"
    ],
    fields: [
      { fieldName: "project_scope", label: "Creative Project Scope", fieldType: "SELECT", isRequired: false, options: ["Logo & Brand Identity Guidelines", "Full Product Packaging Die-Line Art", "Vector Redraw / High-Res Conversion", "Custom 3D Product Mockups", "Social Media & Advertising Campaign Kit"] },
      { fieldName: "file_deliverables", label: "Required Source Files", fieldType: "MULTI_SELECT", isRequired: false, options: ["Adobe Illustrator (.AI / .EPS)", "CorelDRAW (.CDR)", "Print-Ready PDF (CMYK 300DPI)", "Photoshop (.PSD layered)", "Transparent PNG / SVG"] },
      { fieldName: "project_brief", label: "Brief Description of Your Vision", fieldType: "TEXTAREA", isRequired: false, placeholder: "Describe color preferences, target audience, style references, or competitor examples..." }
    ]
  }
];

async function main() {
  console.log("Starting database seed...");

  // 1. Create Default Master Super Admin
  const adminPassword = await bcrypt.hash("Admin@Nirav2026", 10);
  const admin = await prisma.adminUser.upsert({
    where: { email: "admin@niravprint.com" },
    update: {},
    create: {
      name: "Joshu Hagner",
      email: "admin@niravprint.com",
      passwordHash: adminPassword,
      role: "SUPER_ADMIN",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"
    }
  });
  console.log("Admin user created/verified:", admin.email);

  // 1b. Seed BusinessSettings for SCAUP LINE
  await prisma.businessSetting.upsert({
    where: { id: "default" },
    update: {
      businessName: "SCAUP LINE Printing & Packaging",
      businessLogo: "/uploads/scaup-logo.png",
      businessEmail: "contact@scaupline.in",
      businessWebsite: "https://scaupline.in",
      legalEntityName: "SCAUP LINE Creative Print Solutions Private Limited"
    },
    create: {
      id: "default",
      businessName: "SCAUP LINE Printing & Packaging",
      businessLogo: "/uploads/scaup-logo.png",
      businessAddress: "Plot 42, GIDC Industrial Estate, Prahladnagar, Ahmedabad, Gujarat - 380015",
      contactNumber: "+91 93130 58130",
      whatsappNumber: "919313058130",
      businessEmail: "contact@scaupline.in",
      businessWebsite: "https://scaupline.in",
      legalEntityName: "SCAUP LINE Creative Print Solutions Private Limited",
      defaultGstPercent: 18,
      defaultQuotationTerms: "1. 50% advance required before production begins; balance prior to courier dispatch.\n2. Proof approval via WhatsApp is considered final.\n3. Turnaround time: 3-5 business days post artwork approval.",
      defaultGreeting: "Hello! I would like to enquire about SCAUP LINE designing and printing services.",
      closingNote: "Please share the quotation and turnaround schedule."
    }
  });
  console.log("Business settings for SCAUP LINE initialized/verified.");

  // 2. Seed All 18 Categories with Dynamic Form Fields & Image Galleries
  for (const catData of initialCategories) {
    const { fields, gallery, ...cat } = catData;

    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        tagline: cat.tagline,
        description: cat.description,
        icon: cat.icon,
        coverImage: cat.coverImage,
        badge: cat.badge,
        sortOrder: cat.sortOrder,
        isActive: true
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        tagline: cat.tagline,
        description: cat.description,
        icon: cat.icon,
        coverImage: cat.coverImage,
        badge: cat.badge,
        sortOrder: cat.sortOrder,
        isActive: true
      }
    });

    // Gallery images
    if (gallery && gallery.length > 0) {
      await prisma.categoryImage.deleteMany({ where: { categoryId: category.id } });
      for (let i = 0; i < gallery.length; i++) {
        await prisma.categoryImage.create({
          data: {
            categoryId: category.id,
            imageUrl: gallery[i],
            sortOrder: i + 1,
            caption: `${category.name} showcase #${i + 1}`
          }
        });
      }
    }

    // Dynamic Form Fields
    if (fields && fields.length > 0) {
      for (let fIdx = 0; fIdx < fields.length; fIdx++) {
        const field = fields[fIdx];
        await prisma.categoryFormField.upsert({
          where: {
            categoryId_fieldName: {
              categoryId: category.id,
              fieldName: field.fieldName
            }
          },
          update: {
            label: field.label,
            fieldType: field.fieldType,
            options: field.options || null,
            isRequired: field.isRequired,
            placeholder: field.placeholder || null,
            sortOrder: fIdx + 1
          },
          create: {
            categoryId: category.id,
            fieldName: field.fieldName,
            label: field.label,
            fieldType: field.fieldType,
            options: field.options || null,
            isRequired: field.isRequired,
            placeholder: field.placeholder || null,
            sortOrder: fIdx + 1
          }
        });
      }
    }

    console.log(`✓ Seeded category: ${category.name} (${category.slug}) with ${fields.length} dynamic fields`);
  }

  // 3. Seed Sample Enquiries to populate the Board View immediately
  const existingEnquiry = await prisma.enquiry.findFirst();
  if (!existingEnquiry) {
    console.log("Seeding realistic sample customer enquiries and board items...");
    
    // Sample Customer 1
    const cust1 = await prisma.customer.upsert({
      where: { phone: "+919876501234" },
      update: {},
      create: {
        name: "Aarav Sharma",
        phone: "+919876501234",
        email: "aarav@urbanlifestyle.in",
        companyName: "Urban Chic Trends",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        address: "402, High Street Phoenix, Lower Parel"
      }
    });

    // Sample Customer 2
    const cust2 = await prisma.customer.upsert({
      where: { phone: "+919822009988" },
      update: {},
      create: {
        name: "Pooja Mehta",
        phone: "+919822009988",
        email: "pooja.mehta@trendycity.com",
        companyName: "Trendy City Outfits",
        city: "Ahmedabad",
        state: "Gujarat",
        pincode: "380015",
        address: "B-12, Titanium City Centre, Prahlad Nagar"
      }
    });

    // Sample Customer 3
    const cust3 = await prisma.customer.upsert({
      where: { phone: "+919711223344" },
      update: {},
      create: {
        name: "Karan Singhania",
        phone: "+919711223344",
        email: "singhania@fashionable.com",
        companyName: "Fashionable Urban Designs",
        city: "Delhi",
        state: "Delhi",
        pincode: "110001",
        address: "7 Connaught Place, Block C"
      }
    });

    // Sample Customer 4
    const cust4 = await prisma.customer.upsert({
      where: { phone: "+919988776655" },
      update: {},
      create: {
        name: "Vikram Kapoor",
        phone: "+919988776655",
        email: "vikram@citylife.in",
        companyName: "City Life Fashion Statements",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        address: "88 MG Road, Brigade Junction"
      }
    });

    const visitingCardCat = await prisma.category.findUnique({ where: { slug: "visiting-card" } });
    const packagingCat = await prisma.category.findUnique({ where: { slug: "packaging" } });
    const stickerCat = await prisma.category.findUnique({ where: { slug: "sticker" } });
    const catalogueCat = await prisma.category.findUnique({ where: { slug: "catalogue" } });

    // Enquiry 1: Active Order (In Design / Print Queue)
    const enq1 = await prisma.enquiry.create({
      data: {
        enquiryNumber: "AB-119",
        customerId: cust1.id,
        status: "PRINT_QUEUE",
        totalEstimatedCost: 19000,
        notes: "Urban Chic Trends - Premium visiting cards and gold foil hangtags",
        whatsappMessage: "Hello Nirav team, I want to confirm order AB-119 for Urban Chic Trends",
        items: {
          create: [
            {
              categoryId: visitingCardCat.id,
              quantity: 1000,
              formValues: { paper_gsm: "450 GSM Velvet Soft Touch", finish_type: "Spot UV", corners: "Rounded Corners (4 corners)", sides: "Double Sided Full Color" },
              specifications: "Embossed brand monogram in gold foil on front side."
            }
          ]
        },
        quotations: {
          create: {
            quotationNumber: "QUO-AB119",
            subtotal: 16101.69,
            taxPercent: 18,
            taxAmount: 2898.31,
            grandTotal: 19000,
            status: "ACCEPTED",
            payments: {
              create: {
                amountPaid: 10000,
                paymentStatus: "ADVANCE_PAID",
                paymentMethod: "UPI_WHATSAPP",
                transactionRef: "UPI/2026/89410294"
              }
            }
          }
        },
        designRevisions: {
          create: {
            versionNumber: 2,
            designerName: "Neha Patel",
            previewUrls: ["https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=600&q=80"],
            status: "ADMIN_APPROVED",
            approvedByAdmin: true,
            approvedAt: new Date()
          }
        },
        printJob: {
          create: {
            printerName: "Heidelberg 4-Color Speedmaster",
            paperType: "450 GSM Velvet Card",
            totalQuantity: 1000,
            printedQty: 600,
            status: "RUNNING"
          }
        },
        activityTimeline: {
          create: [
            { action: "Enquiry submitted via WhatsApp", performedBy: cust1.phone },
            { action: "Quotation QUO-AB119 generated and approved by customer", performedBy: "Joshu Hagner" },
            { action: "Design Revision #2 approved by Admin", performedBy: "Joshu Hagner" },
            { action: "Sent to Print Queue", performedBy: "Operator" }
          ]
        }
      }
    });

    // Enquiry 2: Success / Completed Order
    const enq2 = await prisma.enquiry.create({
      data: {
        enquiryNumber: "IJ-345",
        customerId: cust2.id,
        status: "DELIVERED",
        totalEstimatedCost: 25000,
        notes: "Trendy City Outfits - 10,000 Roll Labels & Holographic Stickers",
        items: {
          create: [
            {
              categoryId: stickerCat.id,
              quantity: 10000,
              formValues: { sticker_material: "Holographic Rainbow Foil", cut_style: "Roll Form (For Dispensers)", approx_size: "2 x 2 inches" }
            }
          ]
        },
        courierDelivery: {
          create: {
            courierPartner: "BlueDart Express",
            trackingNumber: "BD-889922001",
            trackingUrl: "https://www.bluedart.com",
            recipientAddress: cust2.address,
            status: "DELIVERED"
          }
        }
      }
    });

    // Enquiry 3: In Delivery
    const enq3 = await prisma.enquiry.create({
      data: {
        enquiryNumber: "OP-234",
        customerId: cust3.id,
        status: "DISPATCHED",
        totalEstimatedCost: 21000,
        notes: "Fashionable Urban Designs - 500 Luxury Corrugated Mailer Boxes",
        items: {
          create: [
            {
              categoryId: packagingCat.id,
              quantity: 500,
              formValues: { packaging_type: "Food Grade Takeaway Boxes", material: "Virgin Kraft Paper (Brown)", custom_dimensions: "10 x 8 x 4 inches" }
            }
          ]
        },
        courierDelivery: {
          create: {
            courierPartner: "Shiprocket",
            trackingNumber: "SR-9988112233",
            trackingUrl: "https://shiprocket.co/tracking",
            recipientAddress: cust3.address,
            status: "IN_TRANSIT"
          }
        }
      }
    });

    // Enquiry 4: Pending / New Review
    const enq4 = await prisma.enquiry.create({
      data: {
        enquiryNumber: "EF-789",
        customerId: cust4.id,
        status: "NEW",
        totalEstimatedCost: 22000,
        notes: "City Life Fashion Statements - 200 Hardbound Luxury Product Catalogues",
        items: {
          create: [
            {
              categoryId: catalogueCat.id,
              quantity: 200,
              formValues: { page_count: "32 to 64 Pages", binding_type: "Hardcover Board Bound", cover_paper: "Hardcase Mounted Board with Gold Foiling" }
            }
          ]
        }
      }
    });

    console.log("✓ Successfully created sample enquiries matching admin board view (AB-119, IJ-345, OP-234, EF-789)");
  }

  console.log("Database seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
