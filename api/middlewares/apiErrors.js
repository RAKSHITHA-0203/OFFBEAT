const notFoundHandler = (req, res) =>
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });

const apiErrorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const uploadStatus = error.code === 'LIMIT_FILE_SIZE' ? 413
    : ['LIMIT_FILE_COUNT', 'LIMIT_PART_COUNT', 'LIMIT_UNEXPECTED_FILE',
      'LIMIT_FIELD_KEY', 'LIMIT_FIELD_VALUE', 'LIMIT_FIELD_COUNT'].includes(error.code) ? 400
      : undefined;
  const requestedStatus = Number(error.statusCode || error.status || uploadStatus);
  const status = Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus <= 599
    ? requestedStatus
    : 500;
  let message = 'Internal server error';

  if (status < 500) {
    if (error.type === 'entity.parse.failed') {
      message = 'Invalid JSON request body';
    } else if (error.type === 'entity.too.large') {
      message = 'Request body is too large';
    } else if (error.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the 10 MB limit';
    } else if (uploadStatus === 400) {
      message = 'Invalid or excessive multipart upload';
    } else {
      message = error.message || 'Request failed';
    }
  } else {
    console.error('Unhandled API error:', error);
  }

  return res.status(status).json({
    success: false,
    message,
  });
};

module.exports = {
  notFoundHandler,
  apiErrorHandler,
};
