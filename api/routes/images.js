const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const ROOT = path.join(__dirname, '..');

// Cache for image map
let imageMapCache = null;

/**
 * Load tourist destination image map
 */
function getImageMap() {
    if (!imageMapCache) {
        try {
            const mapPath = path.join(ROOT, '..', 'client', 'public', 'assets', 'tourist-image-map.json');
            if (fs.existsSync(mapPath)) {
                imageMapCache = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
            }
        } catch (error) {
            console.error('Error loading image map:', error);
            imageMapCache = { place_mappings: {} };
        }
    }
    return imageMapCache;
}

/**
 * GET /api/images/place/:placeId
 * Get optimized images for a place
 */
router.get('/place/:placeId', (req, res) => {
    try {
        const { placeId } = req.params;
        const imageMap = getImageMap();
        const placeImages = imageMap.place_mappings?.[placeId];

        if (!placeImages) {
            return res.status(404).json({
                success: false,
                message: 'No images found for this place',
                images: []
            });
        }

        res.json({
            success: true,
            placeId,
            category: placeImages.category,
            confidence: placeImages.confidence,
            matched: placeImages.matched,
            images: placeImages.images,
            count: placeImages.images.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/images/category/:category
 * Get all images for a category
 */
router.get('/category/:category', (req, res) => {
    try {
        const { category } = req.params;
        const imageMap = getImageMap();

        // Find all places in this category
        const placesInCategory = Object.entries(imageMap.place_mappings || {})
            .filter(([_, data]) => data.category === category)
            .map(([placeId, data]) => ({
                placeId,
                images: data.images,
                confidence: data.confidence
            }));

        res.json({
            success: true,
            category,
            totalPlaces: placesInCategory.length,
            places: placesInCategory,
            totalImages: imageMap.images_per_category?.[category] || 0
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/images/stats
 * Get statistics about image coverage
 */
router.get('/stats', (req, res) => {
    try {
        const imageMap = getImageMap();

        const stats = {
            totalPlaces: imageMap.places_count || 0,
            categories: imageMap.categories || [],
            imagesPerCategory: imageMap.images_per_category || {},
            totalImages: Object.values(imageMap.images_per_category || {}).reduce((a, b) => a + b, 0),
            coverage: {
                directlyMatched: Object.values(imageMap.place_mappings || {})
                    .filter(p => p.matched === true).length,
                fallbackAssigned: Object.values(imageMap.place_mappings || {})
                    .filter(p => p.matched === false && p.images.length > 0).length,
                noImages: Object.values(imageMap.place_mappings || {})
                    .filter(p => p.images.length === 0).length
            }
        };

        stats.coverage.totalCovered = stats.coverage.directlyMatched + stats.coverage.fallbackAssigned;
        stats.coverage.percentage = stats.totalPlaces > 0
            ? ((stats.coverage.totalCovered / stats.totalPlaces) * 100).toFixed(1)
            : 0;

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/images/search
 * Search for images by keyword or place name
 */
router.get('/search', (req, res) => {
    try {
        const { query, category, limit = 10 } = req.query;

        if (!query) {
            return res.status(400).json({
                success: false,
                message: 'Query parameter required'
            });
        }

        const imageMap = getImageMap();
        const searchTerm = query.toLowerCase();

        // This would need place data to search effectively
        // For now, return category images if category is specified
        if (category) {
            const categoryImages = Object.entries(imageMap.place_mappings || {})
                .filter(([_, data]) => data.category === category)
                .flatMap(([_, data]) => data.images)
                .slice(0, parseInt(limit));

            return res.json({
                success: true,
                query,
                category,
                results: categoryImages
            });
        }

        res.json({
            success: true,
            message: 'Search requires category parameter',
            availableCategories: imageMap.categories || []
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/images/invalidate-cache
 * Invalidate cache to reload image map (for updates)
 */
router.post('/invalidate-cache', (req, res) => {
    try {
        imageMapCache = null;
        res.json({
            success: true,
            message: 'Cache invalidated'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
