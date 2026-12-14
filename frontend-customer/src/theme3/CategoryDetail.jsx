import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, FileText, MessageCircle, Upload, X } from 'lucide-react';
import useCategoryEnquiry, { SERVICE_TYPES, QUANTITY_PRESETS, PAPER_PREFERENCES } from '../hooks/useCategoryEnquiry';
import { Eyebrow, Ornament } from './ui';

const boxInput =
  'w-full h-12 bg-[#FBF9F4] border border-[#CFC5B3] focus:border-[#0F0E0C] px-4 font-lux font-medium text-[#0F0E0C] placeholder:text-[#6B645A]/60 outline-none transition-colors';

function Label({ children, required, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="block mb-2.5 font-lux font-semibold text-sm text-[#0F0E0C]">
      {children}
      {required && <span className="text-[#7A5C30]">*</span>}
    </label>
  );
}

// A selectable box: dark when chosen, hairline otherwise.
function Choice({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`border font-lux font-medium text-sm transition-colors cursor-pointer ${
        selected
          ? 'bg-[#0F0E0C] border-[#0F0E0C] text-[#F6F2EA]'
          : 'bg-[#FBF9F4] border-[#CFC5B3] text-[#0F0E0C] hover:border-[#0F0E0C]'
      } ${className}`}
    >
      {children}
    </button>
  );
}

const fileName = (url) => decodeURIComponent(String(url).split('/').pop());

// Theme 3 category page. Form state, validation and submission come from the
// same hook as themes 1 and 2, so every theme submits identical enquiries.
export default function CategoryDetail() {
  const { slug } = useParams();
  const {
    category, loading, activeImages,
    selectedImageIndex, setSelectedImageIndex,
    attachments, setAttachments,
    notes, setNotes,
    quantity, setQuantity,
    customQuantity, setCustomQuantity,
    serviceType, setServiceType,
    paperPreference, setPaperPreference,
    companyName, setCompanyName,
    contactPhone, setContactPhone,
    contactName, setContactName,
    submitting, errorMessage, addedNotice,
    handleDirectSubmit
  } = useCategoryEnquiry(slug);
  const [uploading, setUploading] = React.useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try {
      const data = await (await fetch('/api/upload', { method: 'POST', body })).json();
      if (data.success) setAttachments([...attachments, data.fileUrl]);
      else alert(data.message || 'File upload failed');
    } catch (err) {
      console.error('File upload error:', err);
      alert('Error uploading file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16 grid grid-cols-1 lg:grid-cols-2 gap-16">
        <div className="aspect-[4/5] bg-[#EDE6D8] animate-pulse" />
        <div className="space-y-6 pt-10">
          <div className="h-4 w-40 bg-[#EDE6D8] animate-pulse" />
          <div className="h-16 w-3/4 bg-[#EDE6D8] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-5">
        <h2 className="font-serif text-5xl">Not in the collection</h2>
        <p className="mt-4 font-lux font-medium text-[#6B645A]">This category may have been moved or updated.</p>
        <Link to="/services" className="mt-8 inline-flex items-center gap-3 font-lux text-[12px] uppercase tracking-[0.28em] border-b border-[#0F0E0C] pb-1">
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          The collection
        </Link>
      </div>
    );
  }

  const current = activeImages[selectedImageIndex] || activeImages[0];

  return (
    <div className="bg-[#F6F2EA] text-[#0F0E0C]">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-10 md:py-14">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-3 font-lux text-[11px] uppercase tracking-[0.24em] text-[#6B645A] mb-10">
          <Link to="/" className="hover:text-[#0F0E0C]">Home</Link>
          <span className="text-[#CFC5B3]">/</span>
          <Link to="/services" className="hover:text-[#0F0E0C]">Collection</Link>
          <span className="text-[#CFC5B3]">/</span>
          <span className="text-[#0F0E0C]">{category.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-32">
            <div className="relative">
              <span aria-hidden="true" className="hidden sm:block absolute inset-0 translate-x-4 translate-y-4 border border-[#B8955A]/50" />
              <div className="relative aspect-[4/5] overflow-hidden bg-[#EDE6D8]">
                <img src={current.imageUrl} alt={current.title || category.name} className="w-full h-full object-cover" />
              </div>
            </div>
            {activeImages.length > 1 && (
              <div className="mt-10 flex items-center gap-4">
                {activeImages.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    aria-label={`Show image ${idx + 1}`}
                    className={`w-16 h-20 overflow-hidden transition-all ${
                      selectedImageIndex === idx ? 'ring-1 ring-[#0F0E0C] ring-offset-4 ring-offset-[#F6F2EA]' : 'opacity-50 hover:opacity-100'
                    }`}
                  >
                    <img src={img.imageUrl} alt={img.title || `Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
                <span className="ml-auto font-lux text-[11px] uppercase tracking-[0.24em] text-[#6B645A]">
                  {selectedImageIndex + 1} / {activeImages.length}
                </span>
              </div>
            )}
          </div>

          {/* Details & enquiry */}
          <div className="lg:col-span-6">
            {category.badge && <Eyebrow>{category.badge}</Eyebrow>}
            <h1 className="mt-4 font-serif text-6xl sm:text-7xl leading-[0.95]">{category.name}</h1>
            {category.tagline && <p className="mt-5 font-serif italic text-2xl text-[#7A5C30]">{category.tagline}</p>}
            <p className="mt-6 font-lux font-medium text-[#6B645A] leading-relaxed max-w-lg">
              {category.description || 'Custom art-directed design, precision offset printing, and specialty luxury finishing options.'}
            </p>
            <Ornament className="mt-12 mb-14 !justify-start" />

            <form onSubmit={handleDirectSubmit} noValidate>
              <h2 className="font-serif text-3xl sm:text-4xl">Share your requirements</h2>

              {errorMessage && (
                <div role="alert" className="mt-8 px-5 py-4 border border-[#9B2C2C]/30 bg-[#9B2C2C]/5 font-lux text-sm text-[#7F1D1D] flex items-center gap-3">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="mt-8 space-y-7">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="enq-name" required>Full Name</Label>
                    <input
                      id="enq-name"
                      type="text"
                      autoComplete="name"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Rhea Kapoor"
                      className={boxInput}
                    />
                  </div>
                  <div>
                    <Label htmlFor="enq-phone" required>WhatsApp Mobile Number</Label>
                    <div className="flex">
                      <span className="h-12 px-4 inline-flex items-center border border-r-0 border-[#CFC5B3] bg-[#EDE6D8] font-lux font-semibold text-[#0F0E0C]">+91</span>
                      <input
                        id="enq-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="98200 00000"
                        className={boxInput}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="enq-company">Business / Company Name</Label>
                  <input
                    id="enq-company"
                    type="text"
                    autoComplete="organization"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Optional"
                    className={boxInput}
                  />
                </div>

                <div>
                  <Label>Quantity</Label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {[...QUANTITY_PRESETS, 'custom'].map((q) => (
                      <Choice key={q} selected={quantity === q} onClick={() => setQuantity(q)} className="h-12">
                        {q === 'custom' ? 'Custom' : q}
                      </Choice>
                    ))}
                  </div>
                  {quantity === 'custom' && (
                    <input
                      type="number"
                      min="1"
                      inputMode="numeric"
                      value={customQuantity}
                      onChange={(e) => setCustomQuantity(e.target.value)}
                      placeholder="Enter quantity"
                      aria-label="Custom quantity"
                      className={`${boxInput} mt-2.5`}
                      autoFocus
                    />
                  )}
                </div>

                <div>
                  <Label>Service Required</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SERVICE_TYPES.map((st) => {
                      const selected = serviceType === st.id;
                      return (
                        <Choice
                          key={st.id}
                          selected={selected}
                          onClick={() => setServiceType(st.id)}
                          className="min-h-16 px-4 py-3 flex items-center justify-between gap-3 text-left"
                        >
                          <span>{st.title}</span>
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                              selected ? 'border-[#C9A96E]' : 'border-[#CFC5B3]'
                            }`}
                          >
                            {selected && <span className="w-2 h-2 rounded-full bg-[#C9A96E]" />}
                          </span>
                        </Choice>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label>Paper Preference</Label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PAPER_PREFERENCES.map((p) => (
                      <Choice key={p} selected={paperPreference === p} onClick={() => setPaperPreference(p)} className="h-12 px-2">
                        {p}
                      </Choice>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="enq-notes">Additional Requirements</Label>
                  <textarea
                    id="enq-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Finish, colours, deadline..."
                    className={`${boxInput} h-auto py-3 resize-none`}
                  />
                </div>

                <div>
                  <label className="flex items-center justify-center gap-3 px-4 py-5 border border-dashed border-[#B8955A]/70 bg-[#FBF9F4] hover:border-[#0F0E0C] cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-[#7A5C30]" strokeWidth={1.5} />
                    <span className="font-lux font-medium text-sm text-[#0F0E0C]">
                      {uploading ? 'Uploading…' : 'Upload design (optional)'}
                    </span>
                    <span className="font-lux text-[11px] text-[#6B645A]">PDF, AI, CDR, PSD, JPG, PNG</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.ai,.cdr,.psd,.jpg,.jpeg,.png"
                      onChange={handleUpload}
                      disabled={uploading}
                    />
                  </label>
                  {attachments.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {attachments.map((url, idx) => (
                        <li key={url} className="flex items-center gap-3 px-4 py-2.5 border border-[#DDD5C7] font-lux text-sm text-[#0F0E0C]">
                          <FileText className="w-4 h-4 text-[#7A5C30] shrink-0" strokeWidth={1.5} />
                          <span className="flex-1 truncate">{fileName(url)}</span>
                          <button
                            type="button"
                            onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                            aria-label={`Remove ${fileName(url)}`}
                            className="text-[#6B645A] hover:text-[#0F0E0C] cursor-pointer"
                          >
                            <X className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploading}
                className="mt-10 w-full h-16 px-8 bg-[#0F0E0C] text-[#F6F2EA] font-lux font-semibold text-sm tracking-[0.08em] inline-flex items-center justify-center gap-3 hover:bg-[#C9A96E] hover:text-[#0F0E0C] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <span className="animate-pulse">Opening WhatsApp…</span>
                ) : (
                  <>
                    <MessageCircle className="w-5 h-5" strokeWidth={1.5} />
                    <span>Continue on WhatsApp</span>
                  </>
                )}
              </button>
              <p className="mt-5 font-lux font-medium text-xs text-[#6B645A] text-center">
                You'll review and send the message in WhatsApp. Quotation shared on chat · 100% advance payment.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
