export class AppError extends Error {
  constructor(status, code, message, path) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.path = path;
  }
}

export function errorResponse(error, res) {
  if (error instanceof AppError) {
    const detail = { code: error.code, message: error.message };
    if (error.path) detail.path = error.path;
    return res.status(error.status).json({ error: detail });
  }

  if (error?.name === 'OpenApiValidationError') {
    return res.status(422).json({
      error: {
        code: 'INVALID_SPEC',
        message: error.message,
        path: error.path,
      },
    });
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      error: { code: 'DUPLICATE', message: 'A record with these values already exists.' },
    });
  }

  if (error?.name === 'ValidationError') {
    return res.status(400).json({
      error: { code: 'INVALID_REQUEST', message: 'One or more request values are invalid.' },
    });
  }

  if (error?.type === 'entity.too.large' || error?.status === 413) {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'The request body exceeds the allowed size.' },
    });
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.' },
    });
  }

  console.error('Unhandled request error.');
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' },
  });
}
