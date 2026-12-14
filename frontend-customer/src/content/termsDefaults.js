// Fallback copy of the backend defaults (backend/src/config/siteContentDefaults.js),
// shown until the content API answers.
const DEFAULTS = {
  "page": {
    "eyebrow": "Terms",
    "title": "Terms & Conditions",
    "intro": "",
    "lastUpdated": "November 29, 2026"
  },
  "policies": {
    "items": [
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

export default DEFAULTS;
