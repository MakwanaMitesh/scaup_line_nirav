import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  AlertCircle, CheckCircle2, ExternalLink, Eye, EyeOff, ImagePlus, Info,
  Loader2, Plus, RotateCcw, Save, Trash2, ChevronUp, ChevronDown, Maximize2
} from 'lucide-react';
import AdminLayout from './AdminLayout';
import ImageLightbox from './ImageLightbox';

// The customer website, for the "View website" link.
const WEBSITE_URL = import.meta.env.VITE_WEBSITE_URL || (window.location.port === '3001' ? `${window.location.protocol}//${window.location.hostname}:3000` : window.location.origin);

export const RICH_HINT = 'Put a word between *stars* to show it in the gold handwriting font. Press Enter for a new line.';


const inputClass =
  'w-full bg-[#FAFBFC] border border-[#D0D5DD] rounded-xl px-3.5 py-2 text-xs text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 focus:ring-[#FF5C00] focus:border-transparent transition-all shadow-sm';

function Field({ field, value, onChange, fallbacks }) {
  const id = useId();
  if (field.type === 'image') return <ImageField id={id} field={field} value={value} onChange={onChange} fallback={fallbacks?.[field.name]} />;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-[#344054]">{field.label}</label>
      {field.type === 'textarea' ? (
        <textarea id={id} rows={field.rows || 3} value={value ?? ''} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y`} />
      ) : (
        <input id={id} type="text" value={value ?? ''} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
      {field.hint && <p className="text-[11px] text-[#667085]">{field.hint}</p>}
    </div>
  );
}

// `fallback` = { src, label }: the photo the website shows while this field is empty.
function ImageField({ id, field, value, onChange, fallback }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const shown = value || fallback?.src || '';

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setError('Please choose a JPG, PNG or WebP image.');
    if (file.size > 20 * 1024 * 1024) return setError('Image must be 20 MB or smaller.');
    setError('');
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await axios.post('/api/admin/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data.success) onChange(res.data.fileUrl);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1">
      <span id={`${id}-label`} className="block text-xs font-semibold text-[#344054]">{field.label}</span>
      <div className="flex items-start gap-3">
        {shown ? (
          <button
            type="button"
            onClick={() => setPreview(true)}
            title="Click to preview"
            aria-label={`Preview ${field.previewName || field.label}`}
            className="group relative w-28 h-28 shrink-0 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] overflow-hidden"
          >
            <img src={shown} alt="" className="w-full h-full object-cover" />
            {!value && (
              <span className="absolute top-1.5 left-1.5 bg-white/95 text-[#475467] text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded">Auto</span>
            )}
            <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
              <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </span>
          </button>
        ) : (
          <div className="w-28 h-28 shrink-0 rounded-xl border border-[#EAECF0] bg-[#FAFBFC] flex items-center justify-center">
            <ImagePlus className="w-6 h-6 text-[#98A2B3]" />
          </div>
        )}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            aria-describedby={`${id}-label`}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D0D5DD] bg-white rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            {uploading ? 'Uploading…' : value ? 'Change photo' : 'Upload photo'}
          </button>
          {shown && (
            <button type="button" onClick={() => setPreview(true)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#344054] hover:bg-gray-100 rounded-xl">
              <Maximize2 className="w-4 h-4" /> Preview
            </button>
          )}
          {value && !uploading && (
            <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl">
              <Trash2 className="w-4 h-4" /> Remove
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
        </div>
      </div>
      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
      {!value && fallback?.src ? (
        <p className="text-[11px] text-[#667085]">Now showing: {fallback.label}. Upload a photo to use your own instead.</p>
      ) : (
        field.hint && <p className="text-[11px] text-[#667085]">{field.hint}</p>
      )}
      {preview && (
        <ImageLightbox
          src={shown}
          caption={value ? (field.previewName || field.label) : `${field.previewName || field.label} — ${fallback?.label}`}
          onClose={() => setPreview(false)}
        />
      )}
    </div>
  );
}

function ItemsField({ field, value = [], onChange }) {
  const update = (i, key, v) => onChange(value.map((item, j) => (j === i ? { ...item, [key]: v } : item)));
  const move = (i, dir) => {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };
  const blank = Object.fromEntries(field.itemFields.map((f) => [f.name, '']));

  return (
    <div className="space-y-3">
      <span className="block text-xs font-semibold text-[#344054]">{field.label}</span>
      {value.map((item, i) => (
        <div key={i} className="p-3.5 rounded-xl border border-[#EAECF0] bg-white space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">{field.itemLabel} {i + 1}</span>
            <div className="flex items-center gap-1">
              <button type="button" title="Move up" aria-label={`Move ${field.itemLabel} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} className="p-1.5 rounded-lg text-[#667085] hover:bg-gray-100 disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
              <button type="button" title="Move down" aria-label={`Move ${field.itemLabel} ${i + 1} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)} className="p-1.5 rounded-lg text-[#667085] hover:bg-gray-100 disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
              <button type="button" title="Remove" aria-label={`Remove ${field.itemLabel} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
          {field.itemFields.map((f) => (
            <Field key={f.name} field={f} value={item[f.name]} onChange={(v) => update(i, f.name, v)} />
          ))}
        </div>
      ))}
      {value.length < (field.max || 12) && (
        <button
          type="button"
          onClick={() => onChange([...value, blank])}
          className="w-full py-2.5 border-2 border-dashed border-[#D0D5DD] rounded-xl text-xs font-semibold text-[#667085] hover:border-[#FF5C00] hover:text-[#FF5C00] inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add {field.itemLabel.toLowerCase()}
        </button>
      )}
    </div>
  );
}

/**
 * Editor for one editable area of the website (see backend siteContentDefaults).
 * sections: [{ key, label, desc, toggle?, note?, fields: [...] }]
 * fallbacks: { [sectionKey]: { [imageField]: { src, label } } } photos the website
 *   shows while an image field is empty.
 */
export default function ContentEditor({ contentKey, pageName, description, sections, websitePath = '/', breadcrumbs, fallbacks = {} }) {
  const [content, setContent] = useState(null);
  const [saved, setSaved] = useState(null);
  const [defaults, setDefaults] = useState(null);
  const [active, setActive] = useState(sections[0].key);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  useEffect(() => {
    axios.get(`/api/admin/content/${contentKey}`)
      .then((res) => {
        setContent(res.data.data);
        setSaved(res.data.data);
        setDefaults(res.data.defaults);
      })
      .catch(() => setMessage({ type: 'error', text: `Could not load the ${pageName} content. Please refresh the page.` }))
      .finally(() => setLoading(false));
  }, [contentKey, pageName]);

  const dirty = useMemo(() => content && saved && JSON.stringify(content) !== JSON.stringify(saved), [content, saved]);

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (message?.type !== 'success') return undefined;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const section = sections.find((s) => s.key === active);
  const values = content?.[active] || {};
  const setValue = (name, v) => setContent((c) => ({ ...c, [active]: { ...c[active], [name]: v } }));
  const sectionDirty = (key) => content && saved && JSON.stringify(content[key]) !== JSON.stringify(saved[key]);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await axios.put(`/api/admin/content/${contentKey}`, { data: content });
      setContent(res.data.data);
      setSaved(res.data.data);
      setMessage({ type: 'success', text: 'Saved. The website now shows your changes.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not save. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const resetSection = () => {
    if (!defaults?.[active]) return;
    if (window.confirm(`Put the original text and photos back in "${section.label}"? Click Save afterwards to apply it to the website.`)) {
      setContent((c) => ({ ...c, [active]: defaults[active] }));
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs || ['Content Management', pageName]}>
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#101828]">{pageName} Content</h2>
          <p className="text-xs text-[#667085] mt-0.5">{description} Click Save to publish.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href={WEBSITE_URL + websitePath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D0D5DD] bg-white rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 shadow-sm"
          >
            <ExternalLink className="w-4 h-4" /> View website
          </a>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF5C00] hover:bg-[#E04F00] text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      {message && (
        <div
          role={message.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border ${
            message.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {message.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {message.text}
        </div>
      )}
      {dirty && !message && (
        <div role="status" className="flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border bg-amber-50 border-amber-200 text-amber-800">
          <Info className="w-4 h-4 shrink-0" /> You have unsaved changes. Click "Save changes" to show them on the website.
        </div>
      )}

      {loading ? (
        <div className="py-24 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#98A2B3]" /></div>
      ) : content && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Section list */}
          <nav aria-label={`${pageName} sections`} className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-[#EAECF0] p-2 shadow-sm flex lg:flex-col gap-1 overflow-x-auto lg:sticky lg:top-24">
            {sections.map((s, i) => {
              const hidden = s.toggle && content[s.key]?.visible === false;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActive(s.key)}
                  aria-current={active === s.key ? 'true' : undefined}
                  className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                    active === s.key ? 'bg-[#FFF4EE] text-[#FF5C00]' : 'text-[#475467] hover:bg-gray-50'
                  }`}
                >
                  <span className={`w-5 h-5 shrink-0 rounded-md text-[10px] font-bold flex items-center justify-center ${active === s.key ? 'bg-[#FF5C00] text-white' : 'bg-gray-100 text-[#667085]'}`}>{i + 1}</span>
                  <span className="flex-1 whitespace-nowrap">{s.label}</span>
                  {sectionDirty(s.key) && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title="Unsaved changes" />}
                  {hidden && <EyeOff className="w-3.5 h-3.5 text-[#98A2B3]" aria-label="Hidden on website" />}
                </button>
              );
            })}
          </nav>

          {/* Section editor */}
          <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-2xl border border-[#EAECF0] shadow-sm">
            <div className="px-5 sm:px-6 py-4 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-[#101828]">{section.label}</h3>
                <p className="text-[11px] text-[#667085] mt-0.5">{section.desc}</p>
              </div>
              <div className="flex items-center gap-3">
                {section.toggle && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#344054] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={values.visible !== false}
                      onChange={(e) => setValue('visible', e.target.checked)}
                      className="rounded text-[#FF5C00] focus:ring-[#FF5C00] w-4 h-4 cursor-pointer"
                    />
                    {values.visible !== false ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-[#98A2B3]" />}
                    Show on website
                  </label>
                )}
                <button
                  type="button"
                  onClick={resetSection}
                  title="Put back the original content of this section"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#667085] hover:bg-gray-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>

            <div className={`p-5 sm:p-6 space-y-5 ${section.toggle && values.visible === false ? 'opacity-60' : ''}`}>
              {section.note && (
                <p className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#F5F8FF] border border-[#D1E0FF] text-[11px] text-[#344054]">
                  <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#2E5AAC]" /> {section.note}
                </p>
              )}
              {section.toggle && values.visible === false && (
                <p className="text-[11px] font-semibold text-[#667085]">This section is hidden on the website. You can still edit it.</p>
              )}
              {section.fields.length === 0 && !section.note && (
                <p className="text-xs text-[#667085]">Nothing else to change here.</p>
              )}
              {section.fields.map((f, i) =>
                f.group ? (
                  <h4 key={`g-${i}`} className="pt-3 border-t border-[#EAECF0] text-xs font-bold text-[#101828]">{f.group}</h4>
                ) : f.type === 'items' ? (
                  <ItemsField key={f.name} field={f} value={values[f.name]} onChange={(v) => setValue(f.name, v)} />
                ) : (
                  <Field key={f.name} field={f} value={values[f.name]} onChange={(v) => setValue(f.name, v)} fallbacks={fallbacks[active]} />
                )
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
