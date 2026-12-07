const User = require('../models/UserMySQL');

const MAX_EVENTS = 2000;
const MAX_INTERACTIONS_PER_USER = 100;
const CATEGORY_KEYWORDS = ['heritage', 'beach', 'nature', 'adventure', 'religious'];
const REGION_KEYWORDS = ['north', 'south', 'east', 'west', 'north east', 'northeast'];
const TRACKABLE_TYPES = new Set([
  'search',
  'suggestion_select',
  'tourism_click',
  'view_place',
]);
const INTERACTION_TYPES = new Set(['user_view', 'user_favorite', 'user_search']);

const events = [];

const getPreferencesObject = (preferences) =>
  preferences && typeof preferences === 'object' && !Array.isArray(preferences)
    ? preferences
    : {};

const pushEvent = (event) => {
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
};

const normalizeTerm = (term) =>
  typeof term === 'string' ? term.toLowerCase().trim() : '';

const extractSignalsFromTerms = (terms = []) => {
  const categories = new Set();
  const regions = new Set();

  terms.forEach((term) => {
    const normalized = normalizeTerm(term);
    if (!normalized) return;
    CATEGORY_KEYWORDS.forEach((category) => {
      if (normalized.includes(category)) categories.add(category);
    });
    REGION_KEYWORDS.forEach((region) => {
      if (normalized.includes(region)) regions.add(region);
    });
  });

  return {
    categories: Array.from(categories),
    regions: Array.from(regions),
  };
};

const mergeUnique = (existing = [], additions = []) => {
  const existingItems = Array.isArray(existing) ? existing : [];
  const addedItems = Array.isArray(additions) ? additions : [];
  const combined = [...addedItems, ...existingItems]
    .map((item) => normalizeTerm(item))
    .filter(Boolean);
  return Array.from(new Set(combined)).slice(0, 30);
};

const buildSignalsFromPayload = (payload = {}) => {
  const terms = [
    payload.term,
    payload.label,
    payload.name,
    payload.title,
    payload.address,
    payload.state,
    payload.category,
    payload.region,
  ].filter(Boolean);
  const { categories, regions } = extractSignalsFromTerms(terms);
  if (payload.category) categories.push(payload.category);
  if (payload.region) regions.push(payload.region);

  return { terms, categories, regions };
};

const persistUserPreferences = async (userId, payload) => {
  const user = await User.findByPk(userId);
  if (!user) return;

  const existing = getPreferencesObject(user.preferences);
  const signals = buildSignalsFromPayload(payload);
  user.preferences = {
    ...existing,
    terms: mergeUnique(existing.terms, signals.terms),
    categories: mergeUnique(existing.categories, signals.categories),
    regions: mergeUnique(existing.regions, signals.regions),
    updatedAt: new Date().toISOString(),
  };

  await user.save();
};

const persistInteraction = async (event) => {
  const { userId, placeId } = event.payload;
  if (!userId) return;

  const user = await User.findByPk(userId);
  if (!user) {
    const error = new Error('Cannot persist interaction for a missing user');
    error.code = 'ANALYTICS_USER_NOT_FOUND';
    throw error;
  }

  const existing = getPreferencesObject(user.preferences);
  const interactions = Array.isArray(existing.interactions)
    ? existing.interactions
    : [];
  user.preferences = {
    ...existing,
    interactions: [
      ...interactions,
      {
        action: event.type.slice('user_'.length),
        placeId: placeId || null,
        timestamp: event.timestamp,
      },
    ].slice(-MAX_INTERACTIONS_PER_USER),
    updatedAt: event.timestamp,
  };

  await user.save();
};

const recordEvent = async (event) => {
  if (event.payload.userId && TRACKABLE_TYPES.has(event.type)) {
    await persistUserPreferences(event.payload.userId, event.payload);
  } else if (INTERACTION_TYPES.has(event.type)) {
    await persistInteraction(event);
  }

  pushEvent(event);
};

const getEvents = () => events;

module.exports = {
  getEvents,
  recordEvent,
};
