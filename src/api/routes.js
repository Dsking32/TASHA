import client from './client';

// Public route pages: one per city pair, e.g. "lagos-to-abuja".
export const listRoutes = () => client.get('/routes');

export const getRoute = (slug) => client.get(`/routes/${slug}`);
