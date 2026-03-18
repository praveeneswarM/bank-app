export const getPaginationParams = (query) => {
  const page = parseInt(query.page) || 1;
  const limit = parseInt(query.limit) || 50;
  
  // Validate
  if (page < 1) page = 1;
  if (limit < 1) limit = 50;
  if (limit > 100) limit = 100;
  
  return { page, limit };
};