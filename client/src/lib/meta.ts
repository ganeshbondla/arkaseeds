import { useEffect } from 'react';

function setMeta(selector: string, attr: string, value: string) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const m = selector.match(/\[(name|property)="([^"]+)"\]/);
    if (m) el.setAttribute(m[1]!, m[2]!);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/** Keeps <title> and the description up to date during client-side navigation (first load comes from the server). */
export function useDocumentMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    if (!title) return;
    document.title = title;
    setMeta('meta[property="og:title"]', 'content', title);
    if (description) {
      setMeta('meta[name="description"]', 'content', description);
      setMeta('meta[property="og:description"]', 'content', description);
    }
    const canonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', `${location.origin}${location.pathname}`);
  }, [title, description]);
}
