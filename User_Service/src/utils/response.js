export const successResponse = (data = {}, message = 'Success') => ({
  success: true,
  data,
  message
});

export const errorResponse = (code, message, details = null) => ({
  success: false,
  error: {
    code,
    message,
    ...(details && { details })
  }
});