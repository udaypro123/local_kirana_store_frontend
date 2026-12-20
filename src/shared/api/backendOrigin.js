const backendOrigin = (
  import.meta.env.VITE_BACKEND_ORIGIN
  || (import.meta.env.MODE === 'production' ? 'https://kirana-store-backend-delta.vercel.app' : '')
).replace(/\/+$/, '');

export default backendOrigin;
