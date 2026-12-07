const { parseNonEmptyString } = require('../utils/requestValidation');
const analyticsService = require('../services/analyticsService');

const countBy = (items, selector) => {
  return items.reduce((acc, item) => {
    const key = selector(item);
    if (!key) return acc;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
};

const toTopList = (counts, limit = 5) => {
  return Object.entries(counts)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
};

exports.trackEvent = async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const parsedType = parseNonEmptyString(body.type, { name: 'type', maxLength: 80 });
  const payload = body.payload === undefined ? {} : body.payload;
  let normalizedPayload = payload;
  const textFields = ['path', 'referrer', 'userAgent', 'sessionId'];
  const fieldLimits = { path: 2048, referrer: 2048, userAgent: 500, sessionId: 100 };
  const errors = [];

  if (!parsedType.valid) errors.push({ field: 'type', message: parsedType.error });
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    errors.push({ field: 'payload', message: 'payload must be an object' });
  } else {
    normalizedPayload = { ...payload };
    if (Object.keys(payload).length > 50 || JSON.stringify(payload).length > 20000) {
      errors.push({ field: 'payload', message: 'payload exceeds the supported size' });
    }
    for (const field of ['term', 'label', 'name', 'title', 'address', 'state', 'category', 'region']) {
      if (payload[field] !== undefined &&
          (typeof payload[field] !== 'string' || payload[field].length > 500)) {
        errors.push({ field: `payload.${field}`, message: `${field} must be a string of at most 500 characters` });
      } else if (typeof payload[field] === 'string') {
        normalizedPayload[field] = payload[field].trim();
      }
    }
    if (payload.userId !== undefined &&
        (!['string', 'number'].includes(typeof payload.userId) ||
         (typeof payload.userId === 'string' &&
          (!payload.userId.trim() || payload.userId.length > 128)))) {
      errors.push({ field: 'payload.userId', message: 'userId must be a non-empty string of at most 128 characters or a number' });
    }
    if (typeof payload.userId === 'number' && !Number.isSafeInteger(payload.userId)) {
      errors.push({ field: 'payload.userId', message: 'userId must be a safe integer' });
    }
  }
  const metadata = {};
  textFields.forEach((field) => {
    const value = body[field];
    if (value === undefined) return;
    if (typeof value !== 'string' || value.length > fieldLimits[field]) {
      errors.push({ field, message: `${field} must be a string of at most ${fieldLimits[field]} characters` });
    } else {
      metadata[field] = value.trim();
    }
  });
  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Invalid analytics event', errors });
  }

  const event = {
    type: parsedType.value,
    payload: normalizedPayload,
    path: metadata.path || '',
    referrer: metadata.referrer || '',
    userAgent: metadata.userAgent || '',
    sessionId: metadata.sessionId || 'anonymous',
    timestamp: new Date().toISOString(),
  };
  try {
    await analyticsService.recordEvent(event);
  } catch (error) {
    console.error('Failed to persist analytics event:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record analytics event',
      error: 'internal_error',
    });
  }

  res.status(200).json({ success: true });
};

exports.getSummary = (req, res) => {
  const events = analyticsService.getEvents();
  const pageViews = events.filter((e) => e.type === 'page_view');
  const searches = events.filter((e) => e.type === 'search');
  const listingViews = events.filter((e) => e.type === 'view_place');

  const topPages = toTopList(countBy(pageViews, (e) => e.path));
  const topDestinations = toTopList(
    countBy(searches, (e) => e.payload?.term?.toLowerCase()),
  );
  const topListings = toTopList(
    countBy(listingViews, (e) => e.payload?.title),
  );

  res.status(200).json({
    totalEvents: events.length,
    pageViews: pageViews.length,
    searches: searches.length,
    listingViews: listingViews.length,
    topPages,
    topDestinations,
    topListings,
    recentEvents: events.slice(-10).reverse(),
  });
};
