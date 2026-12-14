import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import axios from 'axios';
import { Eyebrow, Ornament, coverOf, toRoman } from './ui';

export default function Services() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/categories')
      .then(res => {
        if (res.data.success) setCategories(res.data.data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = categories.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(search.toLowerCase())) ||
    (c.tagline && c.tagline.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#F6F2EA] text-[#0F0E0C]">
      {/* Title */}
      <section className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-20 md:pt-28 pb-14 text-center">
        <Eyebrow>{loading ? 'The Collection' : `The Collection · ${categories.length} Categories`}</Eyebrow>
        <h1 className="mt-6 font-serif text-6xl sm:text-7xl leading-none">
          The <em className="font-script not-italic font-normal text-[1.2em] leading-none text-[#7A5C30]">Collection</em>
        </h1>
        <Ornament className="mt-8" />
        <div className="mt-10 relative max-w-md mx-auto">
          <Search className="w-4 h-4 text-[#6B645A] absolute left-0 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Search the collection"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border-b border-[#CFC5B3] focus:border-[#0F0E0C] pl-8 pr-8 py-3 font-lux font-medium text-center text-[#0F0E0C] placeholder:text-[#6B645A]/70 outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 -translate-y-1/2 text-[#6B645A] hover:text-[#0F0E0C]"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </section>

      {/* Index */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-12 pb-28">
        {loading ? (
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-28 bg-[#EDE6D8] animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-serif italic text-2xl text-[#6B645A]">Nothing in the collection matches "{search}".</p>
            <button
              onClick={() => setSearch('')}
              className="mt-6 font-lux text-[12px] uppercase tracking-[0.28em] border-b border-[#0F0E0C] pb-1"
            >
              Clear search
            </button>
          </div>
        ) : (
          <ul className="border-t border-[#CFC5B3]">
            {filtered.map((cat) => (
              <li key={cat.id} className="border-b border-[#CFC5B3]">
                <Link
                  to={`/category/${cat.slug}`}
                  className="group grid grid-cols-[auto_auto_1fr_auto] items-center gap-5 sm:gap-8 py-6 sm:py-7 transition-colors hover:bg-[#EDE6D8]/60 px-2 sm:px-4"
                >
                  <span className="font-serif italic text-lg text-[#7A5C30] w-10 sm:w-12">{toRoman(categories.indexOf(cat) + 1)}</span>
                  <span className="w-16 h-20 sm:w-20 sm:h-24 overflow-hidden bg-[#EDE6D8]">
                    <img
                      src={coverOf(cat)}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-[1200ms] group-hover:scale-110"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif text-3xl sm:text-4xl leading-tight group-hover:italic">{cat.name}</span>
                    <span className="mt-1 block font-lux font-medium text-sm text-[#6B645A] truncate">
                      {cat.tagline || cat.description}
                      {cat.badge && <span className="hidden md:inline text-[#7A5C30]"> · {cat.badge}</span>}
                    </span>
                  </span>
                  <span className="w-11 h-11 rounded-full border border-[#CFC5B3] flex items-center justify-center group-hover:bg-[#0F0E0C] group-hover:border-[#0F0E0C] group-hover:text-[#C9A96E] transition-colors">
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
