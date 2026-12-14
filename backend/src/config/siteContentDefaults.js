// Default content for the editable website areas (CMS).
// Saved content (SiteContent table) is merged over these, so any field the
// admin has not changed keeps the value below.
//
// Text conventions understood by the website:
//   *word*    shows "word" in the script (handwriting) font
//   new line  starts a new line in headings
// Empty image fields fall back to category cover photos.

const HOME_DEFAULTS = {
  hero: {
    visible: true,
    eyebrow: 'Bespoke Print & Packaging Atelier',
    title: 'The art of\n*Exquisite*\nprint.',
    subtitle: 'Stationery, invitations and packaging, designed and crafted to be remembered.',
    primaryButton: 'Discover the collection',
    secondaryButton: 'Private consultation',
    whatsappMessage: 'Hello SCAUP LINE, I would like a private consultation about a print project.',
    mainImage: '',
    mainCaption: '',
    mainLink: '',
    secondImage: '',
    secondLink: ''
  },
  ribbon: {
    visible: true
  },
  collection: {
    eyebrow: 'The Collection',
    title: 'Crafted for every *occasion*',
    searchPlaceholder: 'Search the collection'
  },
  philosophy: {
    visible: true,
    eyebrow: 'Our Philosophy',
    quote: '“What you hold should feel as *considered* as the idea behind it.”',
    items: [
      { title: 'Design', text: 'Art-directed in our own studio, refined until every detail is right.' },
      { title: 'Craft', text: 'Fine papers, foils and finishes, printed and checked with care.' },
      { title: 'Delivery', text: 'Carefully packed and shipped to you, anywhere in India.' }
    ]
  },
  parent: {
    visible: true,
    title: 'SCAUP LINE',
    tagline: 'Design + Print + Deliver',
    lead: 'SCAUP LINE is a part of',
    companyName: 'Samarpan Design',
    text: "Explore our parent company's work and creative journey.",
    buttonText: 'Visit Samarpan Design',
    url: 'https://www.samarpandesign.com'
  },
  // Shown above the footer on every page.
  cta: {
    visible: true,
    eyebrow: 'Commissions',
    title: 'Begin your *commission*',
    text: 'Tell us what you have in mind. We will take it from first sketch to final delivery.',
    primaryButton: 'Start a project',
    primaryLink: '/project-brief',
    secondaryButton: 'WhatsApp consultation',
    whatsappMessage: "Hello SCAUP LINE, I'm reaching out from your website."
  },
  footer: {
    tagline: 'Design, print and packaging — made with care.'
  }
};

// About page. In longer texts an empty line starts a new paragraph.
const ABOUT_DEFAULTS = {
  intro: {
    eyebrow: 'About SCAUP LINE',
    title: 'From Your Idea to Your *Doorstep*.',
    text: 'SCAUP LINE is a Design, Printing and Delivery service provider focused on making the entire process simple and convenient for customers.\n\nWe understand that getting something designed and printed involves multiple steps. Finding a designer, arranging printing, coordinating production and managing delivery can take time and effort.',
    statement: "That's why we bring everything together under one roof.",
    textAfter: 'From understanding your requirements and creating the right design to getting it professionally printed and delivering the finished product directly to your doorstep, we take care of the complete process.',
    goalLead: 'Our goal is simple:',
    goal: 'You tell us what you need, and we take care of the rest.'
  },
  services: {
    visible: true,
    title: 'What We *Do*',
    text: 'At SCAUP LINE, our main focus is on three essential services.',
    items: [
      { title: 'Design', text: 'Every project starts with understanding your ideas and requirements. We create designs that match your needs, business identity and expectations.' },
      { title: 'Print', text: 'Once the design is approved, we arrange printing according to your selected requirements, with attention to print quality, finishing and presentation.' },
      { title: 'Deliver', text: "Our work doesn't end when printing is completed. We take care of packing and delivery arrangements so your finished products reach your doorstep." }
    ]
  },
  onePlace: {
    visible: true,
    title: 'One Place. Complete *Solution*.',
    text: 'Whether you need visiting cards, brochures, flyers, packaging, labels, wedding invitations, banners or any customized printing material, SCAUP LINE makes the process easier.\n\nYou don\'t have to coordinate separately with designers, printers and delivery services. We bring these services together to provide a convenient experience from beginning to end.'
  },
  process: {
    visible: true,
    title: 'How We *Work*',
    items: [
      { title: 'Share Your Requirement', text: 'Tell us what you need through our website or WhatsApp.' },
      { title: 'Design & Discussion', text: 'We understand your requirements and work on the design.' },
      { title: 'Your Approval', text: 'You review the design and confirm it before printing.' },
      { title: 'Printing', text: 'Your approved design moves forward for printing and production.' },
      { title: 'Packing & Quality Check', text: 'The finished products are checked and carefully packed.' },
      { title: 'Delivery to Your Doorstep', text: 'We arrange delivery so your completed order reaches you.' }
    ]
  },
  commitment: {
    visible: true,
    title: 'Our *Commitment*',
    text: 'At SCAUP LINE, we believe that a service should not end with completing the design or printing. It should end when the customer receives the finished product.\n\nWe focus on making every step convenient, from the first conversation to the final delivery.'
  },
  promise: {
    visible: true,
    eyebrow: 'Our Promise',
    quote: 'You Share Your Requirement. We Design It, Print It and Deliver It to Your *Doorstep*.',
    signature: 'SCAUP LINE – Design + Print + Deliver.'
  }
};

// Legal pages. Each section's text: one point per line; a line starting with
// "- " is a sub-point of the line above. A section with a single line is shown
// as a paragraph.
const PRIVACY_DEFAULTS = {
  page: {
    eyebrow: 'Policies',
    title: 'Privacy & Policies',
    intro: '',
    lastUpdated: 'December 10, 2026'
  },
  policies: {
    items: [
      {
        "title": "Order Process",
        "text": "Customers can select the required products or services according to their needs through our website.\nCustomers must provide all the necessary details, including quantity, size, and material specifications.\nIf the design is already prepared, customers must share the design file along with their company logo.\nOnce all the details have been received, a quotation will be prepared and sent to the customer via WhatsApp.\nUpon approval of the quotation, 100% advance payment is required to proceed.\nThe order will be confirmed only after the full payment has been received and verified.\nOnce the order is confirmed, the Design, Approval, Printing, and Delivery processes will begin.\nSubmitting an enquiry through our website does not mean that the order is confirmed."
      },
      {
        "title": "Payment Policy",
        "text": "For every order placed through SCAUP LINE, 100% advance payment is mandatory.\nPartial payments will not be accepted.\nCredit facilities or post-payment options are not available.\nCash on Delivery (COD) and any other payment exceptions will not be accepted.\nOrders will be confirmed only after the full payment has been received and verified.\nAny additional work or services beyond the agreed scope will be subject to extra charges, which must be cleared before the work begins."
      },
      {
        "title": "Design and Artwork Policy",
        "text": "Customers must provide a high-resolution (HD) company logo file for use in the design.\nDuplicate designs of any existing company will not be created.\nOnce the design is prepared, a proof will be shared with the customer for approval.\nCustomers are responsible for carefully checking all details in the design, including names, addresses, phone numbers, dates, spellings, and any other information.\nBefore printing, the final design will be shared with the customer for one last review. Customers must carefully verify and approve the final artwork. The printing process will begin only after receiving final approval from the customer.\nNo changes will be accepted once the printing process has started."
      },
      {
        "title": "Printing Policy",
        "text": "Minor variations in material, paper, colour, cutting and finishing may occur during the printing process.\nColours displayed on the screen may differ slightly from the actual printed colours.\nBefore printing, the final design will be shared with the customer for approval.\nPrinting will begin only after receiving approval from the customer.\nIf any issue arises related to printing, customers can contact SCAUP LINE for assistance.\nOnce the design is completed, the printing process will take approximately 5–6 working days. Customers will be notified if there are any unexpected delays."
      },
      {
        "title": "Cancellation and Replacement Policy",
        "text": "To cancel an order, customers must contact SCAUP LINE directly.\nRefund eligibility will be determined based on the following factors:\n- Whether the order processing has started or not.\n- Whether the design has been prepared or not.\n- Whether the materials have been purchased or not.\n- Whether printing or production has started or not.\n- Whether the order has been dispatched or not.\nIf the purchased product is found to be defective or damaged, the customer will be eligible for a refund of the amount paid.\nReturn or replacements will be considered only in cases involving defective, damaged, incorrect or missing products.\nCustomers must provide their order ID along with clear photographs or videos as proof of the reported issue.\nAny complaint regarding a damaged or defective product must be reported within 48 hours."
      },
      {
        "title": "Shipping and Delivery Policy",
        "text": "Once the printing process is completed, SCAUP LINE will arrange for the order to be delivered to the address provided by the customer.\nCustomer's personal information will be kept secure and confidential.\nCustomer's designs, logos, and photographs will not be used for marketing or promotional purposes without their consent.\nFree delivery will be provided across India.\nDelivery status updates will be shared with customers via WhatsApp.\nCustomers must provide a correct and complete delivery address to ensure smooth delivery."
      },
      {
        "title": "Customer Support and Complaint Policy",
        "text": "Customers can contact SCAUP LINE through its official communication channels for any queries or complaints related to orders, designs, payments, printing, or delivery.\nAll customer complaints will be addressed within 3 business days."
      }
    ]
  }
};

const TERMS_DEFAULTS = {
  page: {
    eyebrow: 'Terms',
    title: 'Terms & Conditions',
    intro: '',
    lastUpdated: 'November 29, 2026'
  },
  policies: {
    items: [
      {
        "title": "Quotations & Pricing",
        "text": "All pricing provided on the platform is quotation-based. Estimates depend upon exact paper specifications, foil die requirements, box dimensions, and current raw material costs. Formal quotations are valid for 15 calendar days from the date of issuance."
      },
      {
        "title": "Artwork & Design Proof Approvals",
        "text": "Customers are responsible for reviewing and verifying all spelling, contact numbers, colors, and layout alignments on the shared digital proof. Once written approval is received on WhatsApp or email, printing commences immediately. SCAUP LINE is not liable for errors present in approved proofs."
      },
      {
        "title": "Color Matching & Commercial Tolerances",
        "text": "Due to screen color calibration variations (RGB screens vs. CMYK/Pantone offset ink reproduction), minor optical shade differences within standard 5% delta tolerances may occur. Specialty stocks (such as kraft or textured linen) will naturally influence the ink absorption and appearance."
      },
      {
        "title": "Payment Terms",
        "text": "Standard custom orders require a 50% advance deposit to schedule design vectorization and plate making, with the remaining balance due prior to courier dispatch."
      },
      {
        "title": "Courier & Delivery",
        "text": "All shipments are inspected and packaged in protective corrugated cartons. SCAUP LINE provides tracking details upon dispatch. We are not liable for transit delays caused by extreme weather, regional logistics strikes, or incorrect delivery addresses provided by the client."
      }
    ]
  }
};

// Our Work page (/our-work). page.visible = false hides the whole page and its
// menu links. Each project's specs: one per line. The filter tabs are made from
// the projects' categories.
const OUR_WORK_DEFAULTS = {
  page: {
    visible: true,
    eyebrow: "Portfolio & Archives",
    title: "Selected Work",
    text: "A curation of brand identity artifacts, bespoke rigid packaging, fine art invitation suites, and precision-engineered commercial print specimens.",
    allLabel: "All Works"
  },
  projects: {
    items: [
      {
        title: "Solstice Botanical Rigid Suite",
        client: "Solstice Skincare",
        category: "Packaging",
        year: "2026",
        image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=85",
        description: "Custom rigid presentation box with 2mm kappa board structure, bronze foil stamping, matte velvet lamination, and precision die-cut foam.",
        specs: "2mm Japanese Kappa Board\nBronze Metallic Hot Foil\nVelvet Die-Cut Insert\nMagnetic Seal"
      },
      {
        title: "Architectural Studio Monogram Suite",
        client: "Forma Architecture Studio",
        category: "Stationery",
        year: "2026",
        image: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=1200&q=85",
        description: "600 GSM double-thick duplexed Italian cotton board with blind debossed structural grid and edge gilding in matte charcoal.",
        specs: "600 GSM Cotton Board\nBlind Architectural Deboss\nEdge Foil Gilding\nBespoke Envelopes"
      },
      {
        title: "The Royal Mirage Heritage Wedding Suite",
        client: "The Oberoi Palace & Resorts",
        category: "Invitations",
        year: "2026",
        image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=85",
        description: "Handcrafted deckle-edge 350 GSM cotton paper, pure gold screen-printed calligraphy, custom botanical envelope liners, and wax seal closures.",
        specs: "350 GSM Deckle-Edge Cotton\nGold Calligraphy Screen\nCustom Liner Print\nHand-Poured Wax Seal"
      },
      {
        title: "Artisanal Distillery Small-Batch Decals",
        client: "Highland & Oak Co.",
        category: "Labels & Decals",
        year: "2025",
        image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1200&q=85",
        description: "Waterproof synthetic estate roll labels featuring high-build raised tactile Spot UV varnish and intricate custom rotary die cuts.",
        specs: "Synthetic Estate Paper\nHigh-Build Raised UV\nWaterproof Barrier\nRotary Contour Die"
      },
      {
        title: "Vanguard Corporate Editorial Annual",
        client: "Vanguard Capital Partners",
        category: "Editorial",
        year: "2025",
        image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=85",
        description: "Swiss layflat binding with singer stitch thread, multi-substrate pages featuring translucent vellum overlays and metallic pantone inks.",
        specs: "Swiss Layflat Binding\nTranslucent Vellum\nDual Metallic Pantones\nThread Stitch"
      },
      {
        title: "Nomad Coffee Co. Recycled Kraft Pouches",
        client: "Nomad Roasters",
        category: "Packaging",
        year: "2025",
        image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=1200&q=85",
        description: "FSC-certified 100% compostable barrier pouches with matte monochrome water-based ink printing and one-way degassing valves.",
        specs: "FSC Recycled Kraft\nWater-Based Flexo Inks\nCompostable Barrier\nDegassing Valve"
      }
    ]
  },
  cta: {
    visible: true,
    title: "Have a custom concept in mind?",
    text: "Our atelier engineers custom dies, unprinted structural mockups, and specialized finishing treatments for discerning brands.",
    buttonText: "Start Your Project Brief",
    buttonLink: "/project-brief",
    projectButtonText: "Request Similar Project"
  }
};

module.exports = {
  home: HOME_DEFAULTS,
  about: ABOUT_DEFAULTS,
  privacy: PRIVACY_DEFAULTS,
  terms: TERMS_DEFAULTS,
  ourWork: OUR_WORK_DEFAULTS
};
