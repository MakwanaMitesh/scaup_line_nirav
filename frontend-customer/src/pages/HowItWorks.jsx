import React from 'react';
import { ArrowRight, CheckCircle2, MessageSquare, Truck, ShieldCheck, Palette, Printer, Sparkles, FileCheck, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';

export default function HowItWorks() {
  const { settings, getWhatsAppLink } = useSettings();

  const steps = [
    {
      num: "01",
      title: "DISCOVER",
      subtitle: "Briefing & Specification",
      desc: "Explore our 18+ print disciplines—from foil-embossed business cards and rigid packaging to corporate brochures and synthetic labels. Specify your paper weight (GSM), dimensions, and finishing treatments.",
      details: "Upload your existing vector artwork or describe your conceptual vision directly in our streamlined Project Brief."
    },
    {
      num: "02",
      title: "DESIGN",
      subtitle: "Creative Direction & 3D Prototyping",
      desc: "Our graphic studio develops tailored visual concepts, typographic hierarchies, and structural die-lines. For bespoke packaging, we render realistic 3D mockups visualizing foil reflectance and box closure mechanics.",
      details: "Collaborate directly with our design team with rapid iterations until the concept aligns with your brand standards."
    },
    {
      num: "03",
      title: "APPROVE",
      subtitle: "Prepress Sign-Off & Verification",
      desc: "Before any paper is fed into our presses, you receive high-resolution digital proofs and color-calibrated PDF specimens. We never print without your formal written approval.",
      details: "Full transparency: all bleed lines, trim margins, folding scores, and Pantone inks are clearly annotated."
    },
    {
      num: "04",
      title: "PRODUCE",
      subtitle: "Precision Printing & Luxury Finishing",
      desc: "Your order enters production on calibrated Heidelberg multi-color offset presses or high-fidelity HP Indigo digital machines. Specialty finishes—hot foil stamping, blind embossing, spot UV, and die-cutting—are executed in-house.",
      details: "Our printmasters continuously monitor ink density, dot gain, and substrate registration throughout the entire press run."
    },
    {
      num: "05",
      title: "DELIVER",
      subtitle: "Inspection & Tracked Transit",
      desc: "Every finished unit undergoes a 3-stage manual inspection. Pieces are moisture-sealed in poly-sleeves, packed into heavy-duty corrugated cartons, and handed to express tracked courier networks.",
      details: "Real-time courier consignment number sent directly to your WhatsApp for end-to-end tracking to your doorstep."
    }
  ];

  return (
    <div className="min-h-screen py-16 md:py-24 bg-[#F7F6F2] text-[#171717]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12">

        {/* Header */}
        <div className="max-w-3xl mb-16 border-b border-[#E5E3DD] pb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="text-xs font-mono font-semibold tracking-widest text-[#E76F35] uppercase">
              Production Methodology
            </span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl text-[#171717] tracking-tight mb-4">
            Simple Process. <br />
            Exceptional Results.
          </h1>
          <p className="text-sm sm:text-base text-[#686868] leading-relaxed">
            From initial creative specification to final courier dispatch, our transparent 5-stage production pipeline guarantees precision, zero print surprises, and uncompromised quality.
          </p>
        </div>

        {/* Steps List */}
        <div className="space-y-6 mb-16">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="bg-white p-8 sm:p-10 rounded-2xl border border-[#E5E3DD] shadow-sm flex flex-col md:flex-row gap-8 items-start hover:border-[#171717] transition-colors"
            >
              <div className="w-16 h-16 rounded-xl bg-[#F7F6F2] border border-[#E5E3DD] text-[#E76F35] font-mono font-black text-2xl flex items-center justify-center shrink-0">
                {step.num}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <h3 className="font-display font-extrabold text-2xl text-[#171717]">
                    {step.title}
                  </h3>
                  <span className="text-xs font-mono text-[#686868] uppercase tracking-wider">
                    — {step.subtitle}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#686868] leading-relaxed mb-4">
                  {step.desc}
                </p>
                <div className="p-4 bg-[#F7F6F2] rounded-xl border border-[#E5E3DD] text-xs text-[#171717] flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#E76F35] shrink-0" />
                  <span>{step.details}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Bar */}
        <div className="p-10 sm:p-12 rounded-3xl bg-[#171717] text-white text-center">
          <h3 className="font-display font-extrabold text-3xl mb-3">
            Ready to initiate your custom run?
          </h3>
          <p className="text-xs sm:text-sm text-[#A0A0A0] max-w-lg mx-auto mb-8">
            Assemble your custom project brief online or speak directly with our production desk on WhatsApp.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/project-brief"
              className="w-full sm:w-auto px-8 py-4 bg-[#E76F35] text-white rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-white hover:text-[#171717] transition-all"
            >
              Start Project Brief
            </Link>
            <a
              href={getWhatsAppLink("Hello SCAUP LINE, I would like to consult on my upcoming print and design project.")}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-semibold uppercase tracking-wider border border-white/20 transition-all flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4 text-[#25D366]" />
              <span>Consult via WhatsApp</span>
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
