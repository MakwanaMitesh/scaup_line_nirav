import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Maximize2, Star, Trash2 } from 'lucide-react';
import ImageLightbox from './ImageLightbox';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PER_UPLOAD = 10; // backend accepts up to 10 files per request

// Checks picked files; returns { files, error }.
function checkFiles(list) {
  const files = [];
  for (const f of list) {
    if (!ACCEPTED.includes(f.type)) return { files: [], error: `"${f.name}" is not a JPG, PNG or WebP image.` };
    if (f.size > MAX_BYTES) return { files: [], error: `"${f.name}" is larger than 20 MB.` };
    files.push(f);
  }
  return { files, error: '' };
}

// Upload files to a category, 10 at a time. The first photo of a category with
// no cover becomes the cover.
export async function uploadCategoryPhotos(categoryId, files, onProgress) {
  for (let i = 0; i < files.length; i += MAX_PER_UPLOAD) {
    const body = new FormData();
    files.slice(i, i + MAX_PER_UPLOAD).forEach((f) => body.append('images', f));
    await axios.post(`/api/admin/categories/${categoryId}/images/upload`, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress && e.total && onProgress(Math.round(((i + (e.loaded / e.total) * Math.min(MAX_PER_UPLOAD, files.length - i)) / files.length) * 100))
    });
  }
  await ensureCover(categoryId);
}

// Make sure one photo is the cover (first one if none is).
async function ensureCover(categoryId, images) {
  const list = images || (await axios.get(`/api/admin/categories/${categoryId}/images`)).data.data || [];
  if (list.length === 0) {
    await axios.put(`/api/admin/categories/${categoryId}`, { coverImage: null });
    return;
  }
  if (!list.some((img) => img.isFeatured)) {
    await axios.put(`/api/admin/categories/images/${list[0].id}`, { isFeatured: true });
  }
}

function Tile({ src, isCover, busy, onCover, onDelete, onLeft, onRight, onPreview }) {
  return (
    <div className={`group relative aspect-square rounded-xl overflow-hidden border bg-gray-50 ${isCover ? 'border-[#FF5C00] ring-2 ring-[#FF5C00]/30' : 'border-[#EAECF0]'}`}>
      <button type="button" onClick={onPreview} title="Click to preview" aria-label="Preview photo" className="block w-full h-full">
        <img src={src} alt="" className="w-full h-full object-cover" />
      </button>
      {isCover && (
        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 bg-[#FF5C00] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
          <Star className="w-3 h-3 fill-white" /> Cover
        </span>
      )}
      {busy ? (
        <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#FF5C00]" />
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-0 p-1.5 flex items-center justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <div className="flex gap-1">
            {onLeft && <IconBtn title="Move left" onClick={onLeft}><ChevronLeft className="w-3.5 h-3.5" /></IconBtn>}
            {onRight && <IconBtn title="Move right" onClick={onRight}><ChevronRight className="w-3.5 h-3.5" /></IconBtn>}
          </div>
          <div className="flex gap-1">
            <IconBtn title="Preview" onClick={onPreview}><Maximize2 className="w-3.5 h-3.5" /></IconBtn>
            {onCover && !isCover && <IconBtn title="Make cover photo" onClick={onCover}><Star className="w-3.5 h-3.5" /></IconBtn>}
            <IconBtn title="Remove photo" danger onClick={onDelete}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ title, onClick, danger, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`p-1 rounded-md bg-white/95 shadow-sm ${danger ? 'text-red-600 hover:bg-red-50' : 'text-[#344054] hover:bg-white'}`}
    >
      {children}
    </button>
  );
}

/**
 * Photos of one category, inside the Add / Edit Category form.
 * - Editing (categoryId set): photos upload and change right away.
 * - Creating (no categoryId): picked photos wait in `pending` and are uploaded
 *   by the form after the category is created.
 */
export default function CategoryPhotos({ categoryId, pending = [], onPendingChange, onChanged }) {
  const inputRef = useRef(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [previews, setPreviews] = useState([]);
  const [lightbox, setLightbox] = useState(null); // src of the photo being previewed

  const load = async () => {
    if (!categoryId) return [];
    const res = await axios.get(`/api/admin/categories/${categoryId}/images`);
    const list = res.data.data || [];
    setImages(list);
    return list;
  };

  useEffect(() => {
    setImages([]);
    setError('');
    if (!categoryId) return;
    setLoading(true);
    load().catch(() => setError('Could not load photos.')).finally(() => setLoading(false));
  }, [categoryId]);

  // Object URLs for photos waiting to be uploaded (create mode).
  useEffect(() => {
    const urls = pending.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [pending]);

  const run = async (id, fn) => {
    setBusyId(id);
    setError('');
    try {
      await fn();
      const list = await load();
      await ensureCover(categoryId, list);
      await load();
      onChanged && onChanged();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePick = async (e) => {
    const { files, error: err } = checkFiles(Array.from(e.target.files || []));
    e.target.value = '';
    setError(err);
    if (!files.length) return;

    if (!categoryId) {
      onPendingChange([...pending, ...files]);
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      await uploadCategoryPhotos(categoryId, files, setProgress);
      await load();
      onChanged && onChanged();
    } catch (er) {
      setError(er.response?.data?.message || 'Upload failed. Please try again.');
      await load().catch(() => {});
    } finally {
      setUploading(false);
    }
  };

  const move = (index, dir) => run(images[index].id, async () => {
    const ids = images.map((img) => img.id);
    [ids[index], ids[index + dir]] = [ids[index + dir], ids[index]];
    await axios.post(`/api/admin/categories/${categoryId}/images/reorder`, { imageIds: ids });
  });

  const movePending = (index, dir) => {
    const next = [...pending];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    onPendingChange(next);
  };

  const count = categoryId ? images.length : pending.length;

  return (
    <div className="p-4 rounded-2xl bg-[#FAFBFC] border border-[#EAECF0] space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="block text-xs font-bold text-[#101828]">Photos {count > 0 && <span className="text-[#667085] font-semibold">({count})</span>}</span>
          <span className="block text-[11px] text-[#667085]">
            The <Star className="inline w-3 h-3 -mt-0.5" /> cover photo shows on the website's category list. JPG, PNG or WebP, up to 20 MB each.
          </span>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 border border-[#D0D5DD] bg-white rounded-xl text-xs font-semibold text-[#344054] hover:bg-gray-50 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {uploading ? `Uploading ${progress}%` : 'Add Photos'}
        </button>
        <input ref={inputRef} type="file" multiple accept={ACCEPTED.join(',')} className="hidden" onChange={handlePick} />
      </div>

      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}

      {loading ? (
        <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#98A2B3]" /></div>
      ) : count === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full py-8 border-2 border-dashed border-[#D0D5DD] rounded-xl flex flex-col items-center gap-1.5 text-[#667085] hover:border-[#FF5C00] hover:text-[#FF5C00] transition-colors"
        >
          <ImagePlus className="w-6 h-6" />
          <span className="text-xs font-semibold">Click to add photos</span>
          <span className="text-[11px]">You can select many photos at once</span>
        </button>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {categoryId
            ? images.map((img, i) => (
                <Tile
                  key={img.id}
                  src={img.imageUrl}
                  onPreview={() => setLightbox(img.imageUrl)}
                  isCover={img.isFeatured}
                  busy={busyId === img.id}
                  onCover={() => run(img.id, () => axios.put(`/api/admin/categories/images/${img.id}`, { isFeatured: true }))}
                  onDelete={() => {
                    if (window.confirm('Remove this photo?')) run(img.id, () => axios.delete(`/api/admin/categories/images/${img.id}`));
                  }}
                  onLeft={i > 0 ? () => move(i, -1) : null}
                  onRight={i < images.length - 1 ? () => move(i, 1) : null}
                />
              ))
            : pending.map((f, i) => (
                <Tile
                  key={`${f.name}-${f.size}-${f.lastModified}-${i}`}
                  src={previews[i]}
                  onPreview={() => setLightbox(previews[i])}
                  isCover={i === 0}
                  onDelete={() => onPendingChange(pending.filter((_, j) => j !== i))}
                  onLeft={i > 0 ? () => movePending(i, -1) : null}
                  onRight={i < pending.length - 1 ? () => movePending(i, 1) : null}
                />
              ))}
        </div>
      )}

      {lightbox && <ImageLightbox src={lightbox} onClose={() => setLightbox(null)} />}

      {!categoryId && pending.length > 0 && (
        <p className="text-[11px] text-[#667085]">The first photo will be the cover. Photos upload when you click "Create Category".</p>
      )}
    </div>
  );
}
