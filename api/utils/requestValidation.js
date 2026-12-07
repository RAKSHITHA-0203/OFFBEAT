const result = (valid, value = undefined, error = null) => ({
  valid,
  value,
  error,
});

const isMongoObjectId = (value) =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseEmail = (value, options = {}) => {
  const { name = 'email' } = options;
  const parsed = parseNonEmptyString(value, { name, maxLength: 254 });
  if (!parsed.valid) return parsed;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.value)) {
    return result(false, undefined, `${name} must be a valid email address`);
  }
  return result(true, parsed.value.toLowerCase());
};

const parseInteger = (value, options = {}) => {
  const {
    defaultValue,
    min,
    max,
    name = 'value',
  } = options;

  if (value === undefined || value === null || value === '') {
    if (defaultValue !== undefined) {
      return parseInteger(defaultValue, { min, max, name });
    }
    return result(false, undefined, `${name} is required`);
  }

  if (typeof value === 'number') {
    if (!Number.isInteger(value)) {
      return result(false, undefined, `${name} must be an integer`);
    }
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return result(false, undefined, `${name} must be an integer`);
    }
  } else {
    return result(false, undefined, `${name} must be an integer`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    return result(false, undefined, `${name} must be a safe integer`);
  }
  if (min !== undefined && parsed < min) {
    return result(false, undefined, `${name} must be at least ${min}`);
  }
  if (max !== undefined && parsed > max) {
    return result(false, undefined, `${name} must be at most ${max}`);
  }

  return result(true, parsed);
};

const parseIntegerQuery = (value, options = {}) =>
  parseInteger(value, options);

const parseBoolean = (value, options = {}) => {
  const {
    defaultValue,
    name = 'value',
  } = options;

  if (value === undefined || value === null || value === '') {
    if (defaultValue !== undefined) {
      return parseBoolean(defaultValue, { name });
    }
    return result(false, undefined, `${name} is required`);
  }

  if (typeof value === 'boolean') {
    return result(true, value);
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) {
      return result(true, true);
    }
    if (['false', '0', 'no', 'off'].includes(normalized)) {
      return result(true, false);
    }
  }

  if (typeof value === 'number' && (value === 0 || value === 1)) {
    return result(true, value === 1);
  }

  return result(false, undefined, `${name} must be true or false`);
};

const parseNonEmptyString = (value, options = {}) => {
  const {
    defaultValue,
    minLength,
    maxLength,
    name = 'value',
  } = options;

  if (value === undefined || value === null) {
    if (defaultValue !== undefined) {
      return parseNonEmptyString(defaultValue, { minLength, maxLength, name });
    }
    return result(false, undefined, `${name} is required`);
  }

  if (typeof value !== 'string') {
    return result(false, undefined, `${name} must be a string`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return result(false, undefined, `${name} must not be empty`);
  }
  if (minLength !== undefined && trimmed.length < minLength) {
    return result(false, undefined, `${name} must be at least ${minLength} characters`);
  }
  if (maxLength !== undefined && trimmed.length > maxLength) {
    return result(false, undefined, `${name} must be at most ${maxLength} characters`);
  }

  return result(true, trimmed);
};

const parseOptionalString = (body, fieldName, options = {}) => {
  const bodyValue = body && typeof body === 'object' ? body[fieldName] : undefined;

  if (bodyValue === undefined || bodyValue === null || bodyValue === '') {
    return result(true, options.defaultValue);
  }

  return parseNonEmptyString(bodyValue, {
    ...options,
    name: options.name || fieldName,
  });
};

const parseOptionalInteger = (body, fieldName, options = {}) => {
  const bodyValue = body && typeof body === 'object' ? body[fieldName] : undefined;

  if (bodyValue === undefined || bodyValue === null || bodyValue === '') {
    return result(true, options.defaultValue);
  }

  return parseInteger(bodyValue, {
    ...options,
    name: options.name || fieldName,
  });
};

const parseOptionalBoolean = (body, fieldName, options = {}) => {
  const bodyValue = body && typeof body === 'object' ? body[fieldName] : undefined;

  if (bodyValue === undefined || bodyValue === null || bodyValue === '') {
    return result(true, options.defaultValue);
  }

  return parseBoolean(bodyValue, {
    ...options,
    name: options.name || fieldName,
  });
};

const parseOptionalBodyFields = (body, fields = {}) => {
  const data = {};
  const errors = [];

  Object.entries(fields).forEach(([fieldName, options]) => {
    const type = options.type || 'string';
    let parsed;

    if (type === 'integer') {
      parsed = parseOptionalInteger(body, fieldName, options);
    } else if (type === 'boolean') {
      parsed = parseOptionalBoolean(body, fieldName, options);
    } else {
      parsed = parseOptionalString(body, fieldName, options);
    }

    if (!parsed.valid) {
      errors.push({ field: fieldName, message: parsed.error });
    } else if (parsed.value !== undefined) {
      data[fieldName] = parsed.value;
    }
  });

  return {
    valid: errors.length === 0,
    data,
    errors,
  };
};

module.exports = {
  isMongoObjectId,
  escapeRegex,
  parseEmail,
  parseInteger,
  parseIntegerQuery,
  parseBoolean,
  parseNonEmptyString,
  parseOptionalString,
  parseOptionalInteger,
  parseOptionalBoolean,
  parseOptionalBodyFields,
};
