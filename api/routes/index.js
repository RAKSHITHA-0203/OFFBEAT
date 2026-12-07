const express = require('express');
const router = express.Router();
const multer = require('multer');
const os = require('os');

// Import controllers
const userController = require('../controllers/userController');
const placeController = require('../controllers/placeController');
const bookingController = require('../controllers/bookingController');
const analyticsController = require('../controllers/analyticsController');
const uploadController = require('../controllers/uploadController');
const chatbotController = require('../controllers/chatbotController');
const recommendationController = require('../controllers/recommendationController');
const tourismController = require('../controllers/tourismController');
const datasetController = require('../controllers/datasetController');
const mlHealthController = require('../controllers/mlHealthController');
const { getModel } = require('../utils/mlModel');
const { isLoggedIn } = require('../middlewares/user');

// Import images route
const imagesRouter = require('./images');

// Configure multer for file uploads
const upload = multer({
  dest: os.tmpdir(),
  limits: {
    files: 10,
    fileSize: 10 * 1024 * 1024,
    parts: 30,
  },
});

const validateRecommendationInput = (body) => {
  if (body === undefined || body === null) return { valid: true, value: {} };
  if (typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: [{ field: 'body', message: 'Recommendation input must be an object' }] };
  }
  if (Object.keys(body).length > 20) {
    return { valid: false, errors: [{ field: 'body', message: 'Recommendation input has too many fields' }] };
  }

  const errors = [];
  const stringFields = ['budget_range', 'tourism_type', 'region_type', 'best_time_of_day'];
  stringFields.forEach((field) => {
    if (body[field] === undefined) return;
    if (typeof body[field] !== 'string' || body[field].length > 100) {
      errors.push({ field, message: `${field} must be a string of at most 100 characters` });
    }
  });

  if (body.rating !== undefined) {
    const rating = typeof body.rating === 'string' && body.rating.trim() !== ''
      ? Number(body.rating)
      : body.rating;
    if (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 5) {
      errors.push({ field: 'rating', message: 'rating must be a number from 0 to 5' });
    }
  }

  ['season', 'best_season'].forEach((field) => {
    if (body[field] === undefined) return;
    const values = Array.isArray(body[field]) ? body[field] : [body[field]];
    if (values.length > 12 || values.some((value) =>
      typeof value !== 'string' || value.trim().length === 0 || value.length > 40,
    )) {
      errors.push({ field, message: `${field} must contain at most 12 non-empty strings of at most 40 characters` });
    }
  });

  if (body.activities !== undefined &&
      (!Array.isArray(body.activities) || body.activities.length > 50 ||
       body.activities.some((activity) =>
         typeof activity !== 'string' || !activity.trim() || activity.length > 100,
       ))) {
    errors.push({ field: 'activities', message: 'activities must contain at most 50 non-empty strings of at most 100 characters' });
  }

  return {
    valid: errors.length === 0,
    errors,
    value: body,
  };
};

// User routes
router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/google-login', userController.googleLogin);
router.post('/google-link', isLoggedIn, userController.linkGoogleAccount);
router.post('/upload-picture', userController.uploadPicture);
router.put('/update-user', isLoggedIn, userController.updateUserDetails);
router.get('/logout', userController.logout);
router.get('/users/me', isLoggedIn, userController.getCurrentUser);
router.get('/users/me/listings', isLoggedIn, userController.getCurrentUserListings);
router.get('/users/me/bookings', isLoggedIn, userController.getCurrentUserBookings);
router.get('/users/me/reviews', isLoggedIn, userController.getCurrentUserReviews);
router.get('/users/me/saved', isLoggedIn, userController.getCurrentUserSaved);

// Place routes
router.post('/add-place', isLoggedIn, placeController.addPlace);
router.get('/user-places', isLoggedIn, placeController.userPlaces);
router.put('/update-place', isLoggedIn, placeController.updatePlace);
router.get('/places', placeController.getPlaces);
router.get('/places/search/:key', placeController.searchPlaces);
router.get('/search/:key', placeController.searchPlaces);
router.get('/places/:id', placeController.singlePlace);

// Booking routes
router.post('/create-booking', isLoggedIn, bookingController.createBookings);
router.get('/get-bookings', isLoggedIn, bookingController.getBookings);

// Analytics routes
router.post('/analytics/track', analyticsController.trackEvent);
router.get('/analytics/summary', analyticsController.getSummary);

// Upload routes
router.post('/upload', upload.array('photos'), uploadController.uploadPhoto);
router.post('/upload-by-link', uploadController.uploadByLink);

// AI/ML routes - Chatbot
router.post('/chatbot/chat', chatbotController.chat);
router.post('/chatbot/train', chatbotController.train);
router.get('/chatbot/stats', chatbotController.getStats);
router.post('/chatbot/clear-context', chatbotController.clearContext);

// AI/ML routes - Recommendations
router.get('/recommendations/similar/:id', recommendationController.getSimilarProperties);
router.get('/recommendations/personalized', recommendationController.getPersonalizedRecommendations);
router.get('/recommendations/trending', recommendationController.getTrending);
router.post('/recommendations/track', recommendationController.trackInteraction);
router.get('/ml/health', mlHealthController.getMlHealth);
router.post('/recommend', (req, res) => {
	try {
		const validation = validateRecommendationInput(req.body);
		if (!validation.valid) {
			return res.status(400).json({
				success: false,
				message: 'Invalid recommendation input',
				errors: validation.errors,
			});
		}
		const model = getModel();
		const recommendations = model.getRecommendations(validation.value, 5);

		return res.status(200).json({
			success: true,
			count: recommendations.length,
			recommendations,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: 'Failed to generate recommendations',
			error: 'internal_error',
		});
	}
});

// Tourism Information routes
router.get('/tourism/destination/:name', tourismController.getDestinationInfo);
router.get('/tourism/category/:category', tourismController.getDestinationsByCategory);
router.get('/tourism/region/:region', tourismController.getDestinationsByRegion);
router.get('/tourism/search', tourismController.searchDestinations);
router.get('/tourism/suggest', tourismController.getPrefixSuggestions);
router.post('/tourism/personalized', tourismController.getPersonalizedDestinations);
router.get('/tourism/categories', tourismController.getCategories);
router.get('/tourism/regions', tourismController.getRegions);
router.get('/tourism/random', tourismController.getRandomDestinations);
router.get('/tourism/all', tourismController.getAllDestinations);

// Dataset/Raw Data routes
router.get('/dataset/manifest', datasetController.getManifest);
router.get('/dataset/categories', datasetController.getCategories);
router.get('/dataset/category/:category', datasetController.getCategoryImages);
router.get('/dataset/hidden-places', datasetController.getHiddenPlaces);

// Images routes - Optimized tourist destination images
router.use('/images', imagesRouter);

module.exports = router;