import React from 'react';
import { HelpCircle, Sparkles, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';

export default function FAQ() {
  const { getWhatsAppLink } = useSettings();
  const categories = [
    {
      title: "Orders & Quotation",
      faqs: [
        {
          q: "How do I place an order if there is no customer login?",
          a: "You simply browse our services, choose your options (like GSM, lamination, and quantities), upload reference files if any, and submit your enquiry. A WhatsApp chat opens with your prefilled specifications. We provide a customized quote directly over WhatsApp."
        },
        {
          q: "Why is pricing quotation-based instead of fixed?",
          a: "Bespoke designing and industrial printing vary drastically depending on customized dimensions, specialty paper stock (e.g. velvet soft-touch vs metallic board), foiling dies, and courier weight. Quotation-based pricing guarantees you get the most accurate, competitive rate without hidden markups."
        },
        {
          q: "Can I combine multiple categories into a single enquiry?",
          a: "Yes! Add as many services as you want (e.g. Visiting Cards + Letterheads + Rigid Boxes) to your Enquiry Cart. All configured items are saved in our database and bundled into a single WhatsApp enquiry message."
        }
      ]
    },
    {
      title: "Design & Artwork Proofing",
      faqs: [
        {
          q: "What file formats can I upload for printing?",
          a: "We accept high-resolution PDF (print-ready CMYK 300 DPI), Adobe Illustrator (.AI), CorelDRAW (.CDR), Photoshop (.PSD), SVG, PNG, and JPG. If you only have a rough sketch or logo PNG, our design team will vectorize and redraw it for you."
        },
        {
          q: "Will you print without my confirmation?",
          a: "Never. Every project goes through a digital proofing stage where our designers share realistic mockups. Production starts only after you officially approve the final proof on WhatsApp."
        }
      ]
    },
    {
      title: "Quality, Packaging & Courier",
      faqs: [
        {
          q: "What is your 4-point Quality Inspection?",
          a: "Before packaging, each job is inspected for: 1. Optical color gamut & registration accuracy; 2. Die-cutting & folding alignment; 3. Surface finish (foil adhesion & lamination); 4. Exact piece count and flaw segregation."
        },
        {
          q: "How are products packaged for shipping?",
          a: "All items are sealed in moisture-proof poly-wraps and cushioned inside heavy-duty 5-ply corrugated shipper boxes with corner edge protectors to eliminate transit damage."
        },
        {
          q: "How do I track my courier shipment?",
          a: "Once dispatched via partners like BlueDart, DTDC, or Shiprocket, we send your live AWB tracking number and link directly on WhatsApp and record it in our administrative tracking system."
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen py-16 bg-[#F7F6F3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#202020]/10 text-xs font-semibold text-[#202020] mb-4">
            <HelpCircle className="w-3.5 h-3.5 text-[#E87532]" />
            <span>Answers to Common Inquiries</span>
          </div>
          <h1 className="font-display font-black text-4xl sm:text-5xl text-[#202020] tracking-tight mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-[#777777]">
            Everything you need to know about our designing, printing, and delivery process.
          </p>
        </div>

        {/* Categories of FAQs */}
        <div className="space-y-12">
          {categories.map((cat, idx) => (
            <div key={idx} className="space-y-4">
              <h3 className="font-display font-bold text-xl text-[#202020] pb-2 border-b border-[#202020]/10">
                {cat.title}
              </h3>
              <div className="space-y-4">
                {cat.faqs.map((faq, fIdx) => (
                  <div key={fIdx} className="bg-white p-6 rounded-2xl border border-[#202020]/10 shadow-sm">
                    <h4 className="font-bold text-sm text-[#202020] mb-2">{faq.q}</h4>
                    <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Still have questions */}
        <div className="mt-16 p-8 rounded-3xl bg-white border border-[#202020]/10 text-center shadow-sm">
          <h3 className="font-display font-bold text-xl text-[#202020] mb-2">Have a question not listed here?</h3>
          <p className="text-xs text-[#777777] mb-6">
            Our printing specialists are available to answer any technical or substrate queries.
          </p>
          <a
            href={getWhatsAppLink('Hello, I have a question about SCAUP LINE services.')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#E87532] text-white rounded-xl text-xs font-bold shadow-sm"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask Us on WhatsApp</span>
          </a>
        </div>

      </div>
    </div>
  );
}
