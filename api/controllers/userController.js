const User = require('../models/UserMySQL');
const Place = require('../models/Place');
const Booking = require('../models/Booking');
const cloudinary = require('cloudinary').v2;
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const cookieToken = require('../utils/cookieToken');
const { getCookieTimeDays, getJwtExpirySeconds } = require('../utils/authTokenConfig');
const CustomError = require('../utils/customError');
const googleTokenVerifier = require('../services/googleTokenVerifier');
const { GoogleTokenVerificationError } = googleTokenVerifier;
const {
  parseEmail,
  parseNonEmptyString,
} = require('../utils/requestValidation');

const demoUsers = new Map();

const isAuthenticationConfigured = () =>
  typeof process.env.JWT_SECRET === 'string' && Boolean(process.env.JWT_SECRET.trim());

const authenticationUnavailable = (res) =>
  res.status(503).json({
    success: false,
    message: 'Authentication is temporarily unavailable',
    code: 'AUTH_SERVICE_UNAVAILABLE',
  });

const parsePassword = (value) => {
  if (typeof value !== 'string' || value.length === 0 || value.length > 128) {
    return { valid: false, error: 'password must be a non-empty string of at most 128 characters' };
  }
  return { valid: true, value };
};

const parsePictureUrl = (value) => {
  const parsed = parseNonEmptyString(value, { name: 'picture', maxLength: 2048 });
  if (!parsed.valid) return parsed;
  try {
    const url = new URL(parsed.value);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol');
    return { valid: true, value: parsed.value };
  } catch (error) {
    return { valid: false, error: 'picture must be a valid HTTP or HTTPS URL' };
  }
};

const requestBody = (req) =>
  req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};

const getSafeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  delete plain.password;
  delete plain.googleSubject;
  return plain;
};

const sendAuthResponse = (user, res) => {
  if (!isAuthenticationConfigured()) {
    return authenticationUnavailable(res);
  }

  if (user && typeof user.getJwtToken === 'function') {
    return cookieToken(user, res);
  }

  const jwtSecret = process.env.JWT_SECRET;
  const cookieTimeDays = getCookieTimeDays();
  const isProduction = process.env.NODE_ENV === 'production';

  const token = jwt.sign({ id: user.id }, jwtSecret, {
    expiresIn: getJwtExpirySeconds(),
  });

  return res
    .status(200)
    .cookie('token', token, {
      expires: new Date(Date.now() + cookieTimeDays * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
    })
    .json({
      success: true,
      user: getSafeUser(user),
    });
};

const isMongoConnected = () => {
  try {
    return Boolean(Place?.db?.readyState === 1);
  } catch (error) {
    return false;
  }
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };

  delete plain.password;
  delete plain.googleSubject;

  return {
    ...plain,
    email_verified: Boolean(plain.email_verified),
    phone_verified: Boolean(plain.phone_verified),
    id_verified: Boolean(plain.id_verified),
  };
};

const parseSavedPlaces = (user) => {
  const saved = user?.preferences?.savedPlaces;
  if (!Array.isArray(saved)) return [];
  return saved;
};

// Register user
exports.register = async (req, res, next) => {
  const body = requestBody(req);
  const parsedName = parseNonEmptyString(body.name, { name: 'name', maxLength: 100 });
  const parsedEmail = parseEmail(body.email);
  const parsedPassword = parsePassword(body.password);
  if (!parsedName.valid || !parsedEmail.valid || !parsedPassword.valid) {
    return res.status(400).json({
      message: 'Please provide valid name, email and password',
      errors: [
        !parsedName.valid && { field: 'name', message: parsedName.error },
        !parsedEmail.valid && { field: 'email', message: parsedEmail.error },
        !parsedPassword.valid && { field: 'password', message: parsedPassword.error },
      ].filter(Boolean),
    });
  }
  const normalizedBody = {
    name: parsedName.value,
    email: parsedEmail.value,
    password: parsedPassword.value,
  };
  if (!isAuthenticationConfigured()) return authenticationUnavailable(res);

  try {
    const { name, password } = normalizedBody;
    const normalizedEmail = normalizedBody.email;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
    });

    sendAuthResponse(user, res);
  } catch (err) {
    try {
      const { name, email: normalizedEmail, password } = normalizedBody;

      if (demoUsers.has(normalizedEmail)) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const demoUser = {
        id: `demo-${Date.now()}`,
        name,
        email: normalizedEmail,
        password: hashedPassword,
        picture:
          'https://res.cloudinary.com/rahul4019/image/upload/w_1000,c_fill,ar_1:1,g_auto,r_max,bo_5px_solid_red,b_rgb:262c35/v1695133265/pngwing.com_zi4cre.png',
        preferences: {
          terms: [],
          categories: [],
          regions: [],
          updatedAt: null,
        },
      };

      demoUsers.set(normalizedEmail, demoUser);
      return sendAuthResponse(demoUser, res);
    } catch (fallbackErr) {
      console.error('Registration error:', err);
      console.error('Registration fallback error:', fallbackErr);
      return res.status(500).json({ message: 'Error during registration', error: 'internal_error' });
    }
  }
};

// Login user
exports.login = async (req, res, next) => {
  const body = requestBody(req);
  const parsedEmail = parseEmail(body.email);
  const parsedPassword = parsePassword(body.password);
  if (!parsedEmail.valid || !parsedPassword.valid) {
    return res.status(400).json({
      message: 'Please provide a valid email and password',
      errors: [
        !parsedEmail.valid && { field: 'email', message: parsedEmail.error },
        !parsedPassword.valid && { field: 'password', message: parsedPassword.error },
      ].filter(Boolean),
    });
  }
  const normalizedBody = {
    email: parsedEmail.value,
    password: parsedPassword.value,
  };
  if (!isAuthenticationConfigured()) return authenticationUnavailable(res);

  try {
    const { email: normalizedEmail, password } = normalizedBody;

    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(401).json({ message: 'User not found with this email' });
    }

    const isPasswordValid = await user.isValidatedPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Password is incorrect' });
    }

    sendAuthResponse(user, res);
  } catch (err) {
    try {
      const { email: normalizedEmail, password } = normalizedBody;

      const demoUser = demoUsers.get(normalizedEmail);
      if (!demoUser) {
        return res.status(503).json({
          success: false,
          message: 'Authentication is temporarily unavailable',
          code: 'AUTH_SERVICE_UNAVAILABLE',
        });
      }

      const isPasswordValid = await bcrypt.compare(password, demoUser.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Password is incorrect' });
      }

      return sendAuthResponse(demoUser, res);
    } catch (fallbackErr) {
      console.error('Login error:', err);
      console.error('Login fallback error:', fallbackErr);
      return res.status(500).json({ message: 'Error during login', error: 'internal_error' });
    }
  }
};

const verifyGoogleRequest = async (req, res) => {
  const body = requestBody(req);
  const idToken = body.idToken;
  if (typeof idToken !== 'string' || !idToken.trim() || idToken.length > 8192) {
    res.status(400).json({
      success: false,
      message: 'A valid Google ID token is required',
      code: 'GOOGLE_ID_TOKEN_REQUIRED',
    });
    return null;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (typeof clientId !== 'string' || !clientId.trim()) {
    res.status(503).json({
      success: false,
      message: 'Google authentication is temporarily unavailable',
      code: 'GOOGLE_AUTH_UNAVAILABLE',
    });
    return null;
  }

  if (!isAuthenticationConfigured()) {
    authenticationUnavailable(res);
    return null;
  }

  try {
    return await googleTokenVerifier.verifyGoogleIdToken(idToken, clientId);
  } catch (error) {
    const isUnverified = error instanceof GoogleTokenVerificationError &&
      error.code === 'GOOGLE_EMAIL_UNVERIFIED';
    const isGoogleUnavailable = [
      'ECONNREFUSED',
      'ECONNRESET',
      'ETIMEDOUT',
      'EAI_AGAIN',
      'ENOTFOUND',
    ].includes(error?.code) || Number(error?.response?.status) >= 500;
    const status = isUnverified ? 403 : isGoogleUnavailable ? 503 : 401;
    const code = isUnverified
      ? 'GOOGLE_EMAIL_UNVERIFIED'
      : isGoogleUnavailable
        ? 'GOOGLE_AUTH_UNAVAILABLE'
        : 'GOOGLE_ID_TOKEN_INVALID';
    res.status(status).json({
      success: false,
      message: isUnverified
        ? 'Google account email must be verified'
        : isGoogleUnavailable
          ? 'Google authentication is temporarily unavailable'
          : 'Google ID token is invalid',
      code,
    });
    return null;
  }
};

// Google login
exports.googleLogin = async (req, res) => {
  const identity = await verifyGoogleRequest(req, res);
  if (!identity) return;

  try {
    const linkedUser = await User.findOne({
      where: { googleSubject: identity.subject },
    });
    if (linkedUser) return sendAuthResponse(linkedUser, res);

    const existingEmailUser = await User.findOne({
      where: { email: identity.email },
    });
    if (existingEmailUser) {
      return res.status(409).json({
        success: false,
        message: 'Sign in to this account and link Google from your profile',
        code: 'GOOGLE_ACCOUNT_LINK_REQUIRED',
      });
    }

    const user = await User.create({
      name: identity.name,
      email: identity.email,
      googleSubject: identity.subject,
      password: crypto.randomBytes(32).toString('hex'),
      ...(identity.picture ? { picture: identity.picture } : {}),
    });
    return sendAuthResponse(user, res);
  } catch (error) {
    return authenticationUnavailable(res);
  }
};

exports.linkGoogleAccount = async (req, res) => {
  const identity = await verifyGoogleRequest(req, res);
  if (!identity) return;
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Sign in before linking a Google account',
    });
  }
  if (identity.email !== String(req.user.email || '').trim().toLowerCase()) {
    return res.status(403).json({
      success: false,
      message: 'The verified Google email must match your account email',
      code: 'GOOGLE_ACCOUNT_EMAIL_MISMATCH',
    });
  }

  try {
    const existingIdentity = await User.findOne({
      where: { googleSubject: identity.subject },
    });
    if (existingIdentity && String(existingIdentity.id) !== String(req.user.id)) {
      return res.status(409).json({
        success: false,
        message: 'This Google account is already linked to another account',
        code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
      });
    }
    if (req.user.googleSubject && req.user.googleSubject !== identity.subject) {
      return res.status(409).json({
        success: false,
        message: 'A different Google account is already linked',
        code: 'GOOGLE_ACCOUNT_ALREADY_LINKED',
      });
    }

    req.user.googleSubject = identity.subject;
    await req.user.save();
    return res.status(200).json({
      success: true,
      user: getSafeUser(req.user),
    });
  } catch (error) {
    return authenticationUnavailable(res);
  }
};

// Upload user picture
exports.uploadPicture = async (req, res, next) => {
  try {
    const parsedUrl = parsePictureUrl(requestBody(req).url);
    if (!parsedUrl.valid) {
      return res.status(400).json({ message: parsedUrl.error });
    }

    res.status(200).json({
      url: parsedUrl.value,
      message: 'Picture uploaded successfully',
    });
  } catch (err) {
    console.error('Picture upload failed:', err);
    res.status(500).json({ message: 'Error uploading picture', error: 'internal_error' });
  }
};

// Update user details
exports.updateUserDetails = async (req, res, next) => {
  try {
    const userData = req.user;
    const body = requestBody(req);
    const hasName = body.name !== undefined;
    const hasPicture = body.picture !== undefined;

    if (!userData) {
      return res.status(401).json({ message: 'You are not authorized to access this page!' });
    }
    if (!hasName && !hasPicture) {
      return res.status(400).json({ message: 'At least one profile field must be provided' });
    }

    const parsedName = hasName
      ? parseNonEmptyString(body.name, { name: 'name', maxLength: 100 })
      : { valid: true };
    const parsedPicture = hasPicture ? parsePictureUrl(body.picture) : { valid: true };
    if (!parsedName.valid || !parsedPicture.valid) {
      return res.status(400).json({
        message: 'Invalid profile data',
        errors: [
          !parsedName.valid && { field: 'name', message: parsedName.error },
          !parsedPicture.valid && { field: 'picture', message: parsedPicture.error },
        ].filter(Boolean),
      });
    }

    const user = await User.findByPk(userData.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (hasName) {
      user.name = parsedName.value;
    }

    if (hasPicture) {
      user.picture = parsedPicture.value;
    }

    await user.save();

    res.status(200).json({
      success: true,
      user: getSafeUser(user),
      message: 'User details updated successfully',
    });
  } catch (err) {
    console.error('User profile update failed:', err);
    res.status(500).json({ message: 'Error updating user details', error: 'internal_error' });
  }
};

// Logout user
exports.logout = async (req, res, next) => {
  try {
    res.clearCookie('token');
    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  } catch (err) {
    console.error('Logout failed:', err);
    res.status(500).json({ message: 'Error during logout', error: 'internal_error' });
  }
};

// Current user profile
exports.getCurrentUser = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const safeUser = sanitizeUser(req.user);
    const metrics = {
      messages_received:
        Number.isFinite(Number(req.user?.messages_received))
          ? Number(req.user.messages_received)
          : null,
      responses_sent:
        Number.isFinite(Number(req.user?.responses_sent))
          ? Number(req.user.responses_sent)
          : null,
      avg_response_time_minutes:
        Number.isFinite(Number(req.user?.avg_response_time_minutes))
          ? Number(req.user.avg_response_time_minutes)
          : null,
    };

    return res.status(200).json({ success: true, user: safeUser, metrics });
  } catch (error) {
    console.error('Profile retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to load profile', error: 'internal_error' });
  }
};

// Current user listings
exports.getCurrentUserListings = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!isMongoConnected()) {
      return res.status(200).json({ success: true, listings: [] });
    }

    const listings = await Place.find({ owner: req.user.id });
    return res.status(200).json({ success: true, listings: Array.isArray(listings) ? listings : [] });
  } catch (error) {
    console.error('User listings retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to load listings', error: 'internal_error' });
  }
};

// Current user bookings (host + guest context)
exports.getCurrentUserBookings = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!isMongoConnected()) {
      return res.status(200).json({ success: true, hostBookings: [], guestBookings: [], bookings: [] });
    }

    const listings = await Place.find({ owner: req.user.id }).select('_id');
    const listingIds = listings.map((item) => item?._id).filter(Boolean);

    const [hostBookings, guestBookings] = await Promise.all([
      listingIds.length ? Booking.find({ place: { $in: listingIds } }).populate('place') : Promise.resolve([]),
      Booking.find({ user: req.user.id }).populate('place'),
    ]);

    return res.status(200).json({
      success: true,
      hostBookings: Array.isArray(hostBookings) ? hostBookings : [],
      guestBookings: Array.isArray(guestBookings) ? guestBookings : [],
      bookings: Array.isArray(hostBookings) ? hostBookings : [],
    });
  } catch (error) {
    console.error('User bookings retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to load bookings', error: 'internal_error' });
  }
};

// Current user reviews (if present on booking docs)
exports.getCurrentUserReviews = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!isMongoConnected()) {
      return res.status(200).json({ success: true, reviews: [] });
    }

    const listings = await Place.find({ owner: req.user.id }).select('_id');
    const listingIds = listings.map((item) => item?._id).filter(Boolean);

    if (!listingIds.length) {
      return res.status(200).json({ success: true, reviews: [] });
    }

    const hostBookings = await Booking.find({ place: { $in: listingIds } }).populate('place');

    const reviews = hostBookings
      .map((booking) => {
        const rating = booking?.rating ?? booking?.review?.rating;
        const comment = booking?.review?.comment ?? booking?.comment;
        if (rating === undefined && !comment) return null;

        return {
          id: booking?._id,
          rating: Number.isFinite(Number(rating)) ? Number(rating) : null,
          comment: comment || '',
          reviewer: booking?.name || 'Guest',
          date: booking?.createdAt || booking?.updatedAt || new Date().toISOString(),
          place: booking?.place || null,
        };
      })
      .filter(Boolean);

    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    console.error('User reviews retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to load reviews', error: 'internal_error' });
  }
};

// Current user saved places / wishlist
exports.getCurrentUserSaved = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const saved = parseSavedPlaces(req.user);
    return res.status(200).json({ success: true, saved });
  } catch (error) {
    console.error('Saved places retrieval failed:', error);
    return res.status(500).json({ success: false, message: 'Failed to load saved places', error: 'internal_error' });
  }
};
