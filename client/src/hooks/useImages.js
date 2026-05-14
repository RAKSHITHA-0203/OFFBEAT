import { useState, useEffect, useCallback, useRef } from 'react';
import { imageLoader } from '../utils/imageLoader';

/**
 * Hook for loading images for a place
 * @param {string} placeId - The ID of the place
 * @returns {Object} - {images, loading, error, category, matched}
 */
export function usePlaceImages(placeId) {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [metadata, setMetadata] = useState({
        category: null,
        matched: false,
        confidence: null
    });

    useEffect(() => {
        const loadImages = async () => {
            if (!placeId) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                const result = await imageLoader.getPlaceImages(placeId);

                if (result.success) {
                    setImages(result.images || []);
                    setMetadata({
                        category: result.category,
                        matched: result.matched,
                        confidence: result.confidence
                    });
                    setError(null);
                } else {
                    setError(result.message || 'Failed to load images');
                    setImages([]);
                }
            } catch (err) {
                setError(err.message);
                setImages([]);
            } finally {
                setLoading(false);
            }
        };

        loadImages();
    }, [placeId]);

    return { images, loading, error, ...metadata };
}

/**
 * Hook for loading images by category
 * @param {string} category - The category name
 * @returns {Object} - {places, loading, error}
 */
export function useCategoryImages(category) {
    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadImages = async () => {
            if (!category) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                const result = await imageLoader.getCategoryImages(category);

                if (result.success) {
                    setPlaces(result.places || []);
                    setError(null);
                } else {
                    setError(result.message || 'Failed to load category images');
                    setPlaces([]);
                }
            } catch (err) {
                setError(err.message);
                setPlaces([]);
            } finally {
                setLoading(false);
            }
        };

        loadImages();
    }, [category]);

    return { places, loading, error };
}

/**
 * Hook for image statistics
 * @returns {Object} - {stats, loading, error}
 */
export function useImageStats() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadStats = async () => {
            try {
                setLoading(true);
                const result = await imageLoader.getStats();
                setStats(result);
                setError(null);
            } catch (err) {
                setError(err.message);
                setStats(null);
            } finally {
                setLoading(false);
            }
        };

        // Initialize and load stats
        imageLoader.initialize().then(() => loadStats());
    }, []);

    return { stats, loading, error };
}

/**
 * Hook for preloading images
 * @param {Array} imageUrls - Array of image URLs to preload
 */
export function usePreloadImages(imageUrls) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const preload = useCallback(async (urls) => {
        if (!urls || urls.length === 0) return;

        try {
            setLoading(true);
            await imageLoader.preloadImages(urls);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        preload(imageUrls);
    }, [imageUrls, preload]);

    return { loading, error };
}

/**
 * Hook for lazy loading a single image
 * @param {string} src - Image source URL
 * @param {string} placeholder - Placeholder image URL
 * @returns {Object} - {ref, isLoaded}
 */
export function useLazyImage(src, placeholder = null) {
    const [isLoaded, setIsLoaded] = useState(false);
    const ref = useRef(null);
    // Use Intersection Observer for lazy loading
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    img.src = src;
                    img.onload = () => setIsLoaded(true);
                    img.onerror = () => setIsLoaded(false);
                    observer.unobserve(img);
                }
            });
        });

        observer.observe(img);
        return () => observer.disconnect();
    } else {
        // Fallback for browsers without Intersection Observer
        img.src = src;
        img.onload = () => setIsLoaded(true);
        img.onerror = () => setIsLoaded(false);
    }
}, [src]);

return { ref, isLoaded };
}

/**
 * Hook to manage image cache
 * @returns {Object} - {cacheStats, clearCache}
 */
export function useImageCache() {
    const [cacheStats, setCacheStats] = useState(null);

    const updateStats = useCallback(() => {
        setCacheStats(imageLoader.getCacheStats());
    }, []);

    const clearCache = useCallback(() => {
        imageLoader.clearCache();
        updateStats();
    }, [updateStats]);

    useEffect(() => {
        updateStats();
    }, [updateStats]);

    return { cacheStats, clearCache };
}
