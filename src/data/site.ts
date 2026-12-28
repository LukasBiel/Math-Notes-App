/** Strona klasy (publiczna) – API panelu. Działa tylko po zalogowaniu (treść jest na serwerze). */

export type SiteKind = 'note' | 'file' | 'video' | 'game' | 'link';

export interface SiteSection {
  id: string;
  classId: string;
  name: string;
  position: number;
}

export interface SiteItem {
  id: string;
  classId: string;
  sectionId: string | null;
  kind: SiteKind;
  title: string;
  url: string | null;
  fileId: string | null;
  fileName: string | null;
  fileSize: number | null;
  noteId: string | null;
  hidden: boolean;
  position: number;
  createdAt: number;
  updatedAt: number;
}

export interface SiteData {
  classes: { id: string; slug: string }[];
  sections: SiteSection[];
  items: SiteItem[];
}

async function call<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...rest,
    headers: json !== undefined ? { 'content-type': 'application/json' } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || (res.status === 401 ? 'Sign in first' : res.statusText || 'Server error'));
  return body as T;
}

export const siteUrl = (slug?: string | null) => `${location.origin}/site${slug ? '/' + slug : ''}`;

export const loadSite = () => call<SiteData>('/api/site');

/** Zmiana adresu strony klasy (/site/<slug>); zmiana nazwy klasy adresu nie zmienia. */
export const setClassSlug = (classId: string, slug: string) =>
  call<{ slug: string }>('/api/site/classes/' + classId, { method: 'PATCH', json: { slug } });

export const addSection = (classId: string, name: string) =>
  call<{ id: string }>('/api/site/sections', { method: 'POST', json: { classId, name } });

export const updateSection = (id: string, patch: { name?: string; position?: number }) =>
  call('/api/site/sections/' + id, { method: 'PATCH', json: patch });

export const deleteSection = (id: string) => call('/api/site/sections/' + id, { method: 'DELETE' });

export const addLink = (p: { classId: string; sectionId: string | null; kind: SiteKind; title: string; url: string }) =>
  call<{ item: SiteItem }>('/api/site/items', { method: 'POST', json: p });

export function uploadFile(file: File, classId: string, sectionId: string | null) {
  const f = new FormData();
  f.set('file', file);
  f.set('classId', classId);
  if (sectionId) f.set('sectionId', sectionId);
  return call<{ item: SiteItem }>('/api/site/upload', { method: 'POST', body: f });
}

export const updateItem = (id: string, patch: Partial<Pick<SiteItem, 'title' | 'sectionId' | 'hidden' | 'position' | 'kind' | 'url'>>) =>
  call<{ item: SiteItem }>('/api/site/items/' + id, { method: 'PATCH', json: patch });

export const deleteItem = (id: string) => call('/api/site/items/' + id, { method: 'DELETE' });

export const linkInfo = (url: string) =>
  call<{ title: string; kind: SiteKind }>('/api/site/link-info?url=' + encodeURIComponent(url)).catch(() => ({ title: '', kind: 'link' as SiteKind }));

export function publishNote(pdf: Blob, p: { noteId: string; classId: string; title: string; section: string; fileName: string }) {
  const f = new FormData();
  f.set('file', new File([pdf], p.fileName, { type: 'application/pdf' }));
  f.set('noteId', p.noteId);
  f.set('classId', p.classId);
  f.set('title', p.title);
  f.set('section', p.section);
  return call<{ item: SiteItem; sectionName: string; classSlug: string | null }>('/api/site/publish-note', { method: 'POST', body: f });
}

export const isVideoUrl = (u: string) => /youtube\.com|youtu\.be|vimeo\.com/i.test(u);
