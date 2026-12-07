const fs = require('fs');
const path = require('path');
const { readValidatedJsonFile } = require('../utils/datasetValidation');
const {
  parseBoolean,
  parseIntegerQuery,
  parseOptionalString,
} = require('../utils/requestValidation');

let manifestCache = null;

const readJsonIfExists = (filePath) => {
  if (!fs.existsSync(filePath)) return [];
  const result = readValidatedJsonFile(filePath, {
    requiredFields: ['id', 'name', 'state'],
    source: path.basename(filePath),
  });
  result.errors.forEach((error) => console.warn(error));
  result.warnings.forEach((warning) => console.warn(warning));
  return result.valid ? result.records : [];
};

const slugify = (value) =>
  String(value || 'unknown')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const toCategoryName = (place) => {
  const tourism = String(place.tourism_type || '').trim();
  if (tourism) return tourism;
  return String(place.region_type || 'Nature').trim();
};

const extFromUrl = (url) => {
  const clean = String(url || '').split('?')[0].split('#')[0];
  const ext = path.extname(clean).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)) return ext;
  return '.jpg';
};

const buildManifestFromPlaces = () => {
  if (manifestCache) return manifestCache;

  const hiddenStatesPath = path.join(__dirname, '../..', 'dataset/hidden_places_states.json');
  const hiddenTerritoriesPath = path.join(__dirname, '../..', 'dataset/hidden_places_territories.json');
  const offbeatPath = path.join(__dirname, '../..', 'offbeat_places.json');

  const states = readJsonIfExists(hiddenStatesPath);
  const territories = readJsonIfExists(hiddenTerritoriesPath);
  const fallback = readJsonIfExists(offbeatPath);

  const places = [...states, ...territories];
  const sourceRaw = places.length ? places : fallback;
  const uniqueByKey = new Map();
  sourceRaw.forEach((place) => {
    const key = String(place.id || `${place.name || ''}|${place.state || ''}`);
    if (!uniqueByKey.has(key)) {
      uniqueByKey.set(key, place);
    }
  });
  const source = [...uniqueByKey.values()];

  if (!source.length) {
    manifestCache = {
      version: '1.1',
      generatedAt: new Date().toISOString(),
      totalImages: 0,
      categories: [],
    };
    return manifestCache;
  }

  const categoryMap = new Map();

  source.forEach((place, idx) => {
    const category = toCategoryName(place);
    const slug = slugify(category);
    const placeId = slugify(place.id || place.name || `${idx + 1}`);
    const images = Array.isArray(place.images) ? place.images.filter(Boolean) : [];

    if (!categoryMap.has(slug)) {
      categoryMap.set(slug, {
        category,
        slug,
        count: 0,
        files: [],
      });
    }

    const entry = categoryMap.get(slug);
    entry.count += 1;

    images.slice(0, 2).forEach((url, imageIndex) => {
      const ext = extFromUrl(url);
      const fileName = `${placeId}-${imageIndex + 1}${ext}`;
      const localRelativePath = `assets/raw-dataset/${slug}/${fileName}`;
      const localAbsolutePath = path.join(__dirname, '../..', 'client/public', localRelativePath);

      entry.files.push({
        name: fileName,
        url: fs.existsSync(localAbsolutePath) ? `/${localRelativePath}` : url,
      });
    });
  });

  const categories = [...categoryMap.values()]
    .map((entry) => ({
      ...entry,
      files: entry.files.slice(0, 20),
    }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  const totalImages = categories.reduce((sum, c) => sum + c.files.length, 0);

  manifestCache = {
    version: '1.1',
    generatedAt: new Date().toISOString(),
    totalImages,
    categories,
  };

  return manifestCache;
};

// Get manifest of available datasets
exports.getManifest = async (req, res) => {
  try {
    const manifest = buildManifestFromPlaces();

    res.status(200).json({
      success: true,
      manifest,
    });
  } catch (err) {
    console.error('Dataset manifest request failed:', err);
    res.status(500).json({
      message: 'Error fetching manifest',
      error: 'internal_error',
    });
  }
};

// Get all categories in dataset
exports.getCategories = async (req, res) => {
  try {
    const manifest = buildManifestFromPlaces();
    const categories = manifest.categories.map((c) => c.category);

    res.status(200).json({
      success: true,
      categories,
    });
  } catch (err) {
    console.error('Dataset categories request failed:', err);
    res.status(500).json({
      message: 'Error fetching categories',
      error: 'internal_error',
    });
  }
};

// Get images in a specific category
exports.getCategoryImages = async (req, res) => {
  try {
    const { category } = req.params;
    if (typeof category !== 'string' || category.length > 100) {
      return res.status(400).json({
        message: 'Category must be a string of at most 100 characters',
        success: false,
      });
    }

    const manifest = buildManifestFromPlaces();
    const match = manifest.categories.find(
      (entry) =>
        entry.slug === slugify(category) ||
        String(entry.category).toLowerCase() === String(category).toLowerCase(),
    );

    if (match) {
      return res.status(200).json({
        success: true,
        category: match.category,
        count: match.files.length,
        images: match.files,
      });
    }

    // List files from the category folder
    const categoryRoot = path.resolve(__dirname, '../..', 'client/public/assets/raw-dataset');
    const categorySlug = slugify(category);
    const categoryPath = path.resolve(categoryRoot, categorySlug);
    if (!categoryPath.startsWith(`${categoryRoot}${path.sep}`)) {
      return res.status(400).json({
        message: 'Invalid category path',
        success: false,
      });
    }

    if (!fs.existsSync(categoryPath)) {
      return res.status(404).json({
        message: `Category "${category}" not found`,
        success: false,
      });
    }

    let images = [];
    try {
      images = fs
        .readdirSync(categoryPath)
        .filter((file) => /\.(jpg|jpeg|png|gif|webp)$/i.test(file))
        .map((file) => ({
          name: file,
          url: `/assets/raw-dataset/${categorySlug}/${file}`,
        }));
    } catch (err) {
      console.log('Error reading category images:', err);
    }

    res.status(200).json({
      success: true,
      category,
      count: images.length,
      images,
    });
  } catch (err) {
    console.error('Dataset category images request failed:', err);
    res.status(500).json({
      message: 'Error fetching category images',
      error: 'internal_error',
    });
  }
};

// Get combined hidden places from states + territories JSON files
exports.getHiddenPlaces = async (req, res) => {
  try {
    const hiddenStatesPath = path.join(__dirname, '../..', 'dataset/hidden_places_states.json');
    const hiddenTerritoriesPath = path.join(__dirname, '../..', 'dataset/hidden_places_territories.json');

    const states = readJsonIfExists(hiddenStatesPath);
    const territories = readJsonIfExists(hiddenTerritoriesPath);

    const qResult = parseOptionalString(req.query, 'q', {
      defaultValue: '',
      maxLength: 100,
      name: 'q',
    });
    const regionResult = parseOptionalString(req.query, 'region', {
      defaultValue: '',
      maxLength: 100,
      name: 'region',
    });
    const limitResult = parseIntegerQuery(req.query.limit, {
      defaultValue: 60,
      min: 1,
      max: 500,
      name: 'limit',
    });
    const offsetResult = parseIntegerQuery(req.query.offset, {
      defaultValue: 0,
      min: 0,
      max: 100000,
      name: 'offset',
    });
    const imagesResult = parseBoolean(req.query.onlyWithImages, {
      defaultValue: true,
      name: 'onlyWithImages',
    });

    const validationErrors = [
      qResult,
      regionResult,
      limitResult,
      offsetResult,
      imagesResult,
    ].filter((item) => !item.valid);

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        message: validationErrors[0].error,
        errors: validationErrors.map((item) => item.error),
      });
    }

    const q = String(qResult.value || '').toLowerCase();
    const region = String(regionResult.value || '').toLowerCase();
    const limit = limitResult.value;
    const offset = offsetResult.value;
    const onlyWithImages = imagesResult.value;

    const all = [...states, ...territories];

    const filtered = all.filter((place) => {
      const name = String(place?.name || '').toLowerCase();
      const state = String(place?.state || '').toLowerCase();
      const district = String(place?.district || '').toLowerCase();
      const description = String(place?.description || '').toLowerCase();
      const tourismType = String(place?.tourism_type || '').toLowerCase();
      const direction = String(place?.direction || '').toLowerCase();
      const hasImages = Array.isArray(place?.images) && place.images.length > 0;

      const matchesQ =
        !q ||
        name.includes(q) ||
        state.includes(q) ||
        district.includes(q) ||
        description.includes(q) ||
        tourismType.includes(q);

      const matchesRegion = !region || region === 'any' || direction.includes(region);
      const matchesImagePolicy = !onlyWithImages || hasImages;

      return matchesQ && matchesRegion && matchesImagePolicy;
    });

    const paged = filtered.slice(offset, offset + limit);

    res.status(200).json({
      success: true,
      count: filtered.length,
      limit,
      offset,
      places: paged,
    });
  } catch (err) {
    console.error('Hidden places request failed:', err);
    res.status(500).json({
      message: 'Error fetching hidden places',
      error: 'internal_error',
    });
  }
};
