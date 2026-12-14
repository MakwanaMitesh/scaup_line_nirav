// Fallback copy of the About page content, used only when the content API cannot be
// reached. The real defaults live in backend/src/config/siteContentDefaults.js and
// the admin edits them in Content Management → About Page.
const ABOUT_DEFAULTS = {
  "intro": {
    "eyebrow": "About SCAUP LINE",
    "title": "From Your Idea to Your *Doorstep*.",
    "text": "SCAUP LINE is a Design, Printing and Delivery service provider focused on making the entire process simple and convenient for customers.\n\nWe understand that getting something designed and printed involves multiple steps. Finding a designer, arranging printing, coordinating production and managing delivery can take time and effort.",
    "statement": "That's why we bring everything together under one roof.",
    "textAfter": "From understanding your requirements and creating the right design to getting it professionally printed and delivering the finished product directly to your doorstep, we take care of the complete process.",
    "goalLead": "Our goal is simple:",
    "goal": "You tell us what you need, and we take care of the rest."
  },
  "services": {
    "visible": true,
    "title": "What We *Do*",
    "text": "At SCAUP LINE, our main focus is on three essential services.",
    "items": [
      {
        "title": "Design",
        "text": "Every project starts with understanding your ideas and requirements. We create designs that match your needs, business identity and expectations."
      },
      {
        "title": "Print",
        "text": "Once the design is approved, we arrange printing according to your selected requirements, with attention to print quality, finishing and presentation."
      },
      {
        "title": "Deliver",
        "text": "Our work doesn't end when printing is completed. We take care of packing and delivery arrangements so your finished products reach your doorstep."
      }
    ]
  },
  "onePlace": {
    "visible": true,
    "title": "One Place. Complete *Solution*.",
    "text": "Whether you need visiting cards, brochures, flyers, packaging, labels, wedding invitations, banners or any customized printing material, SCAUP LINE makes the process easier.\n\nYou don't have to coordinate separately with designers, printers and delivery services. We bring these services together to provide a convenient experience from beginning to end."
  },
  "process": {
    "visible": true,
    "title": "How We *Work*",
    "items": [
      {
        "title": "Share Your Requirement",
        "text": "Tell us what you need through our website or WhatsApp."
      },
      {
        "title": "Design & Discussion",
        "text": "We understand your requirements and work on the design."
      },
      {
        "title": "Your Approval",
        "text": "You review the design and confirm it before printing."
      },
      {
        "title": "Printing",
        "text": "Your approved design moves forward for printing and production."
      },
      {
        "title": "Packing & Quality Check",
        "text": "The finished products are checked and carefully packed."
      },
      {
        "title": "Delivery to Your Doorstep",
        "text": "We arrange delivery so your completed order reaches you."
      }
    ]
  },
  "commitment": {
    "visible": true,
    "title": "Our *Commitment*",
    "text": "At SCAUP LINE, we believe that a service should not end with completing the design or printing. It should end when the customer receives the finished product.\n\nWe focus on making every step convenient, from the first conversation to the final delivery."
  },
  "promise": {
    "visible": true,
    "eyebrow": "Our Promise",
    "quote": "You Share Your Requirement. We Design It, Print It and Deliver It to Your *Doorstep*.",
    "signature": "SCAUP LINE – Design + Print + Deliver."
  }
};

export default ABOUT_DEFAULTS;
