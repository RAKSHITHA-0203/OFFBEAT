const notFoundHandler = (req, res) =>
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });

const apiErrorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const requestedStatus = Number(error.statusCode || error.status);
  const status = Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus <= 599
    ? requestedStatus
    : 500;
  let message = 'Internal server error';

  if (status < 500) {
    if (error.type === 'entity.parse.failed') {
      message = 'Invalid JSON request body';
    } else if (error.type === 'entity.too.large') {
      message = 'Request body is too large';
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
