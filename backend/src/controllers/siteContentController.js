const prisma = require('../config/db');
const DEFAULTS = require('../config/siteContentDefaults');

const MAX_BYTES = 200 * 1024; // generous for text + image URLs
const MAX_ITEMS = 60; // most entries in one list (sections, steps, projects, …)

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Merge saved values over defaults. Objects merge key by key; arrays and plain
// values from the saved data replace the default. Keys unknown to the defaults
// are ignored, so old or stray fields never reach the website.
function mergeOver(defaults, saved) {
  if (!isPlainObject(defaults)) return saved === undefined ? defaults : saved;
  const out = {};
  for (const key of Object.keys(defaults)) {
    const d = defaults[key];
    const s = isPlainObject(saved) ? saved[key] : undefined;
    if (isPlainObject(d)) out[key] = mergeOver(d, s);
    else if (Array.isArray(d)) {
      if (!Array.isArray(s)) out[key] = d;
      else if (isPlainObject(d[0])) {
        // List of items shaped like the first default item; missing fields become ''.
        const blank = Object.fromEntries(Object.keys(d[0]).map((k) => [k, '']));
        out[key] = s.slice(0, MAX_ITEMS).filter(isPlainObject).map((item) => mergeOver(blank, item));
      } else out[key] = s.slice(0, 50).map((v) => String(v));
    }
    else if (s === undefined || s === null) out[key] = d;
    else if (typeof d === 'boolean') out[key] = Boolean(s);
    else out[key] = typeof s === 'string' ? s : String(s);
  }
  return out;
}

async function readContent(key) {
  const row = await prisma.siteContent.findUnique({ where: { key } });
  return { data: mergeOver(DEFAULTS[key], row?.data), updatedAt: row?.updatedAt || null };
}

// PUBLIC: GET /api/content/:key
exports.getPublicContent = async (req, res) => {
  const { key } = req.params;
  if (!DEFAULTS[key]) return res.status(404).json({ success: false, message: 'Unknown content area' });
  try {
    const { data } = await readContent(key);
    res.set('Cache-Control', 'no-cache');
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error reading site content:', error);
    return res.status(500).json({ success: false, message: 'Failed to load content' });
  }
};

// ADMIN: GET /api/admin/content/:key
exports.getContent = async (req, res) => {
  const { key } = req.params;
  if (!DEFAULTS[key]) return res.status(404).json({ success: false, message: 'Unknown content area' });
  try {
    const { data, updatedAt } = await readContent(key);
    return res.json({ success: true, data, defaults: DEFAULTS[key], updatedAt });
  } catch (error) {
    console.error('Error reading site content:', error);
    return res.status(500).json({ success: false, message: 'Failed to load content' });
  }
};

// ADMIN: PUT /api/admin/content/:key  body: { data }
exports.updateContent = async (req, res) => {
  const { key } = req.params;
  if (!DEFAULTS[key]) return res.status(404).json({ success: false, message: 'Unknown content area' });

  const { data } = req.body || {};
  if (!isPlainObject(data)) {
    return res.status(400).json({ success: false, message: 'Content must be an object' });
  }
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_BYTES) {
    return res.status(400).json({ success: false, message: 'Content is too large' });
  }

  try {
    const clean = mergeOver(DEFAULTS[key], data);
    const row = await prisma.siteContent.upsert({
      where: { key },
      update: { data: clean },
      create: { key, data: clean }
    });
    return res.json({ success: true, data: clean, updatedAt: row.updatedAt, message: 'Website content saved' });
  } catch (error) {
    console.error('Error saving site content:', error);
    return res.status(500).json({ success: false, message: 'Failed to save content' });
  }
};
