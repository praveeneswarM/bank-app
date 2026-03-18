 class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || 'INTERNAL_ERROR';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, code = 'BAD_REQUEST') {
    return new AppError(message, 400, code);
  }

  static unauthorized(message, code = 'UNAUTHORIZED') {
    return new AppError(message, 401, code);
  }

  static forbidden(message, code = 'FORBIDDEN') {
    return new AppError(message, 403, code);
  }

  static notFound(message, code = 'NOT_FOUND') {
    return new AppError(message, 404, code);
  }

  static conflict(message, code = 'CONFLICT') {
    return new AppError(message, 409, code);
  }

  static internal(message, code = 'INTERNAL_ERROR') {
    return new AppError(message, 500, code);
  }
}

export default AppError;