import backendOrigin from '@/shared/api/backendOrigin';

const mediaOrigin = import.meta.env.DEV ? '' : backendOrigin;

export default function getMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const path = url.startsWith('/') ? url : `/uploads/${url}`;
  return `${mediaOrigin}${path}`;
}
