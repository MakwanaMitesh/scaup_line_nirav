import { useEffect, useState } from 'react';
import axios from 'axios';

// Page content edited in the admin (Content Management). Each area ("home",
// "about") is fetched once per page load and shared by every component that
// asks for it. If the API cannot be reached, `defaults` are shown.
const cache = {};
const pending = {};

function load(key, defaults) {
  if (!pending[key]) {
    pending[key] = axios
      .get(`/api/content/${key}`)
      .then((res) => (res.data?.success ? res.data.data : defaults))
      .catch(() => defaults)
      .then((data) => {
        cache[key] = data;
        return data;
      });
  }
  return pending[key];
}

export default function useSiteContent(key, defaults) {
  const [content, setContent] = useState(cache[key] || null);

  useEffect(() => {
    if (cache[key]) return undefined;
    let alive = true;
    load(key, defaults).then((c) => alive && setContent(c));
    return () => { alive = false; };
  }, [key, defaults]);

  // `ready` is false until the saved content arrives, so pages can avoid
  // flashing the default text first.
  return { content: content || defaults, ready: Boolean(content) };
}
