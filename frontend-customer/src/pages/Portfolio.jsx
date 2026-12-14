import React, { useMemo, useState, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Maximize2, X, Sparkles, Filter } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import useSiteContent from '../hooks/useSiteContent';
import { SmartLink } from '../theme3/ui';
import OUR_WORK_DEFAULTS from '../content/ourWorkDefaults';

// Our Work page (/our-work). Everything on it is edited in the admin:
// Content Management → Our Work. Turning the page off there hides it and its
// menu links; anyone opening the address is sent to the home page.

const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);

export default function Portfolio() {
  const { content, ready } = useSiteContent('ourWork', OUR_WORK_DEFAULTS);
  const { page, cta } = content;
  const [filter, setFilter] = useState('ALL');
  const [selectedProject, setSelectedProject] = useState(null);
  const lightboxRef = useRef(null);

  const projects = useMemo(
    () => (content.projects.items || [])
      .filter((p) => p.title || p.image)
      .map((p, i) => ({ ...p, id: i, specs: lines(p.specs) })),
    [content.projects.items]
  );
  // Filter tabs: the projects' categories, in the order they first appear.
  const categories = useMemo(
    () => [...new Set(projects.map((p) => p.category?.trim()).filter(Boolean))],
    [projects]
  );

  const filtered = filter === 'ALL' ? projects : projects.filter((p) => p.category?.trim() === filter);

  const openLightbox = (project) => {
    setSelectedProject(project);
    if (lightboxRef.current) {
      lightboxRef.current.showModal();
    }
  };

  const closeLightbox = () => {
    if (lightboxRef.current) {
      lightboxRef.current.close();
    }
    setSelectedProject(null);
  };

  if (ready && page.visible === false) return <Navigate to="/" replace />;

  return (
    <div className={`min-h-screen py-16 md:py-24 bg-[#F7F6F2] text-[#171717] transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">

        {/* Header */}
        <div className="max-w-3xl mb-16 border-b border-[#E5E3DD] pb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="text-xs font-mono font-semibold tracking-widest text-[#E76F35] uppercase">
              {page.eyebrow}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl text-[#171717] tracking-tight mb-4">
            {page.title}
          </h1>
          <p className="text-sm sm:text-base text-[#686868] leading-relaxed">
            {page.text}
          </p>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2 mt-8">
            {categories.length > 1 && [
              { id: 'ALL', label: page.allLabel || 'All Works' },
              ...categories.map((c) => ({ id: c, label: c }))
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                  filter === tab.id
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'bg-white text-[#686868] border border-[#E5E3DD] hover:border-[#171717]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {projects.length === 0 && (
          <p className="py-16 text-center text-sm text-[#686868]">New work will be shown here soon.</p>
        )}

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => openLightbox(item)}
              className="group cursor-pointer bg-white rounded-2xl overflow-hidden border border-[#E5E3DD] hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] overflow-hidden bg-[#171717]">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      loading="lazy"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="px-4 py-2 rounded-full bg-white/90 backdrop-blur-md text-[#171717] text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                      <Maximize2 className="w-3.5 h-3.5" />
                      View Specification
                    </span>
                  </div>
                </div>

                <div className="p-7">
                  <div className="flex items-center justify-between text-xs font-mono text-[#686868] mb-2">
                    <span className="text-[#E76F35] font-semibold">{item.category}</span>
                    <span>{item.year}</span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#171717] group-hover:text-[#E76F35] transition-colors mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#686868] line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="px-7 pb-6 pt-2 flex flex-wrap gap-1.5">
                {item.specs.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md bg-[#F7F6F2] border border-[#E5E3DD] text-[10px] font-medium text-[#686868]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        {cta.visible && (
          <div className="mt-20 p-12 rounded-3xl bg-[#171717] text-white text-center">
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl mb-4">
              {cta.title}
            </h2>
            {cta.text && (
              <p className="max-w-xl mx-auto text-sm text-[#A0A0A0] leading-relaxed mb-8">
                {cta.text}
              </p>
            )}
            {cta.buttonText && (
              <SmartLink
                href={cta.buttonLink || '/project-brief'}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#E76F35] text-white text-xs font-semibold uppercase tracking-wider hover:bg-white hover:text-[#171717] transition-all"
              >
                <span>{cta.buttonText}</span>
                <ArrowRight className="w-4 h-4" />
              </SmartLink>
            )}
          </div>
        )}

      </div>

      {/* Native <dialog> Lightbox Modal */}
      <dialog
        ref={lightboxRef}
        onClick={(e) => {
          if (e.target === lightboxRef.current) closeLightbox();
        }}
        className="rounded-3xl p-0 max-w-3xl w-full bg-white text-[#171717] shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm border border-[#E5E3DD] m-auto outline-none"
      >
        {selectedProject && (
          <div className="relative overflow-hidden">
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-[#E76F35] flex items-center justify-center transition-colors shadow-md"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-[16/10] bg-[#171717] overflow-hidden">
              {selectedProject.image && (
                <img
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="p-8">
              <div className="flex items-center justify-between text-xs font-mono text-[#686868] mb-3">
                <span className="text-[#E76F35] font-semibold">{selectedProject.category}</span>
                <span>{[selectedProject.client, selectedProject.year].filter(Boolean).join(' • ')}</span>
              </div>

              <h3 className="font-display font-extrabold text-2xl text-[#171717] mb-3">
                {selectedProject.title}
              </h3>

              <p className="text-sm text-[#686868] leading-relaxed mb-6">
                {selectedProject.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-8">
                {selectedProject.specs.map((t, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full bg-[#F7F6F2] border border-[#E5E3DD] text-xs font-medium text-[#171717]"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-[#E5E3DD]">
                <button
                  onClick={closeLightbox}
                  className="text-xs uppercase font-semibold text-[#686868] hover:text-[#171717] tracking-wider"
                >
                  Close Window
                </button>

                <Link
                  to="/project-brief"
                  onClick={closeLightbox}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#171717] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#E76F35] transition-colors"
                >
                  <span>{cta.projectButtonText || 'Request Similar Project'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </dialog>

    </div>
  );
}
