const fs = require('fs');
const path = require('path');

let imageMapCache = null;

/**
 * Load the tourist destination image map
 */
function getImageMap() {
    if (!imageMapCache) {
        try {
            const mapPath = path.join(__dirname, '../..', 'client', 'public', 'assets', 'tourist-image-map.json');
            if (fs.existsSync(mapPath)) {
                const data = fs.readFileSync(mapPath, 'utf-8');
                imageMapCache = JSON.parse(data);
            } else {
                imageMapCache = { place_mappings: {}, images_per_category: {} };
            }
        } catch (error) {
            console.error('Error loading image map:', error);
            imageMapCache = { place_mappings: {}, images_per_category: {} };
        }
    }
    return imageMapCache;
}

/**
 * Get images for a specific place by ID
 */
function getImagesForPlace(placeId) {
    const imageMap = getImageMap();
    const placeImages = imageMap.place_mappings?.[placeId];

    if (placeImages && placeImages.images && placeImages.images.length > 0) {
        return {
            images: placeImages.images,
            category: placeImages.category,
            matched: placeImages.matched,
            confidence: placeImages.confidence
        };
    }
    return null;
}

/**
 * Get images by category
 */
function getImagesByCategory(category) {
    const imageMap = getImageMap();
    const categoryImages = [];

    Object.values(imageMap.place_mappings || {}).forEach(mapping => {
        if (mapping.category === category && mapping.images) {
            categoryImages.push(...mapping.images);
        }
    });

    return categoryImages;
}

/**
 * Map state/location to image category
 */
const STATE_TO_CATEGORY = {
    'goa': 'Beach',
    'kerala': 'Beach',
    'andaman': 'Beach',
    'andaman and nicobar': 'Beach',
    'tamil nadu': 'Beach',
    'karnataka': 'Beach',
    'maharashtra': 'Beach',
    'puducherry': 'Beach',
    'himachal pradesh': 'Hill Station',
    'jammu & kashmir': 'Hill Station',
    'jammu and kashmir': 'Hill Station',
    'uttarakhand': 'Hill Station',
    'west bengal': 'Hill Station',
    'haryana': 'Hill Station',
    'delhi': 'garden',
    'rajasthan': 'Historical Monuments',
    'uttar pradesh': 'Historical Monuments',
    'agra': 'Historical Monuments',
    'jaipur': 'Historical Monuments',
    'varanasi': 'Temple',
    'madhya pradesh': 'National_park',
};

/**
 * Enrich a place or array of places with images
 */
function enrichPlacesWithImages(places) {
    if (!places) return null;

    const isArray = Array.isArray(places);
    const placesToProcess = isArray ? places : [places];

    const enriched = placesToProcess.map(place => {
        if (!place) return place;

        // Try to get images by place ID first
        let images = null;

        if (place.id || place._id) {
            const placeId = String(place.id || place._id);
            images = getImagesForPlace(placeId);
        }

        // If no direct match, try category mapping
        if (!images) {
            const state = (place.state || place.State || '').toLowerCase();
            const category = STATE_TO_CATEGORY[state];

            if (category) {
                const categoryImages = getImagesByCategory(category);
                if (categoryImages.length > 0) {
                    images = {
                        images: categoryImages.slice(0, 6), // Get first 6 images
                        category: category,
                        matched: false,
                        confidence: 'medium'
                    };
                }
            }
        }

        // If still no images, try by category if available
        if (!images && place.category) {
            const categoryImages = getImagesByCategory(place.category);
            if (categoryImages.length > 0) {
                images = {
                    images: categoryImages.slice(0, 6),
                    category: place.category,
                    matched: false,
                    confidence: 'medium'
                };
            }
        }

        // Return enriched place
        return {
            ...place,
            ...(images && { images: images.images }),
            ...(images && { imageCategory: images.category }),
            ...(images && { imageConfidence: images.confidence })
        };
    });

    return isArray ? enriched : enriched[0];
}

/**
 * Get featured images for a state/region
 */
function getFeaturedImagesForState(state) {
    const normalizedState = String(state).toLowerCase().trim();
    const category = STATE_TO_CATEGORY[normalizedState];

    if (category) {
        const images = getImagesByCategory(category);
        return {
            state: state,
            category: category,
            images: images.slice(0, 10),
            totalImages: images.length,
            description: `Beautiful ${category.toLowerCase()} destinations in ${state}`
        };
    }

    return null;
}

/**
 * Clear image cache (useful for updates)
 */
function clearImageCache() {
    imageMapCache = null;
}

module.exports = {
    getImageMap,
    getImagesForPlace,
    getImagesByCategory,
    enrichPlacesWithImages,
    getFeaturedImagesForState,
    clearImageCache,
    STATE_TO_CATEGORY
};
