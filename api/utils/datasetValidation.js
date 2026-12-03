const fs = require('fs');

const stripBom = (text) => String(text || '').replace(/^\uFEFF/, '');

const parseJsonText = (text) => {
  const normalized = stripBom(text);
  return JSON.parse(normalized);
};

const extractRecords = (parsed, arrayPath) => {
  if (Array.isArray(parsed)) return parsed;
  if (arrayPath && parsed && Array.isArray(parsed[arrayPath])) {
    return parsed[arrayPath];
  }
  if (parsed && Array.isArray(parsed.places)) return parsed.places;
  if (parsed && Array.isArray(parsed.destinations)) return parsed.destinations;
  return null;
};

const getRecordId = (record) =>
  record?.id ||
  record?.place_id ||
  record?.placeId ||
  record?.Destination_Name ||
  record?.name ||
  null;

const validateDataset = ({
  records,
  requiredFields = ['id', 'name'],
  getId = getRecordId,
  source = 'dataset',
}) => {
  if (!Array.isArray(records)) {
    return {
      valid: false,
      records: [],
      errors: [`${source}: expected a JSON array or a supported records object`],
      warnings: [],
    };
  }

  const errors = [];
  const warnings = [];
  const seenIds = new Map();

  records.forEach((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      warnings.push(`${source}: record ${index + 1} is not an object`);
      return;
    }

    requiredFields.forEach((field) => {
      const value = record[field];
      if (value === undefined || value === null || String(value).trim() === '') {
        warnings.push(`${source}: record ${index + 1} is missing required field "${field}"`);
      }
    });

    const id = getId(record);
    if (id !== null && String(id).trim() !== '') {
      const normalizedId = String(id).trim();
      const lowerId = normalizedId.toLowerCase();
      if (seenIds.has(lowerId)) {
        warnings.push(
          `${source}: duplicate ID "${normalizedId}" at records ${seenIds.get(lowerId)} and ${index + 1}`
        );
      } else {
        seenIds.set(lowerId, index + 1);
      }
    }
  });

  return {
    valid: errors.length === 0,
    records,
    errors,
    warnings,
  };
};

const readValidatedJsonFile = (filePath, options = {}) => {
  if (!fs.existsSync(filePath)) {
    return {
      valid: false,
      records: [],
      errors: [`${options.source || filePath}: file not found`],
      warnings: [],
    };
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = parseJsonText(raw);
    const records = extractRecords(parsed, options.arrayPath);

    if (records === null) {
      return {
        valid: false,
        records: [],
        errors: [`${options.source || filePath}: expected a JSON array or supported records object`],
        warnings: [],
      };
    }

    return validateDataset({
      records,
      requiredFields: options.requiredFields,
      getId: options.getId,
      source: options.source || filePath,
    });
  } catch (error) {
    return {
      valid: false,
      records: [],
      errors: [`${options.source || filePath}: malformed JSON (${error.message})`],
      warnings: [],
    };
  }
};

module.exports = {
  stripBom,
  parseJsonText,
  extractRecords,
  getRecordId,
  validateDataset,
  readValidatedJsonFile,
};
