import backendOrigin from '@/shared/api/backendOrigin';

const mediaOrigin = backendOrigin || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export default function getMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const path = url.startsWith('/') ? url : `/uploads/${url}`;
  return `${mediaOrigin}${path}`;
}
