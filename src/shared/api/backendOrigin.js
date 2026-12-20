const backendOrigin = (import.meta.env.VITE_BACKEND_ORIGIN || '').replace(/\/+$/, '');

export default backendOrigin;
