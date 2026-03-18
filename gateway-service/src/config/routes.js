import { SERVICE_ROUTES } from './constants.js';

export const getServiceUrl = (serviceName) => {
  const envVar = `${serviceName.toUpperCase().replace('-', '_')}_URL`;
  return process.env[envVar];
};

export const getRouteConfig = (path) => {
  for (const [route, config] of Object.entries(SERVICE_ROUTES)) {
    if (path.startsWith(route)) {
      return config;
    }
  }
  return null;
};