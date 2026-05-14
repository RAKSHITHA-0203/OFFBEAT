/**
 * Optimized Image Loader Utility
 * Handles efficient image loading, caching, and lazy loading
 */

class OptimizedImageLoader {
    constructor() {
        this.cache = new Map();
        this.loadingPromises = new Map();
        this.imageMap = null;
    }

    /**
     * Initialize the image loader with the image map
     */
    async initialize() {
        if (this.imageMap) return this.imageMap;

        try {
            const response = await fetch('/api/images/stats');
            if (!response.ok) throw new Error('Failed to fetch image stats');

            const data = await response.json();
            this.imageMap = data.stats;
            return this.imageMap;
        } catch (error) {
            console.error('Failed to initialize image loader:', error);
            return null;
        }
    }

    /**
     * Get images for a place
     */
    async getPlaceImages(placeId, options = {}) {
        const cacheKey = `place_${placeId}`;

        // Return cached if available
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        // Return existing promise if already loading
        if (this.loadingPromises.has(cacheKey)) {
            return this.loadingPromises.get(cacheKey);
        }

        // Fetch images
        const promise = this._fetchPlaceImages(placeId, options);
        this.loadingPromises.set(cacheKey, promise);

        try {
            const result = await promise;
            this.cache.set(cacheKey, result);
            return result;
        } finally {
            this.loadingPromises.delete(cacheKey);
        }
    }

    /**
     * Get images by category
     */
    async getCategoryImages(category, options = {}) {
        const cacheKey = `category_${category}`;

        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const response = await fetch(`/api/images/category/${category}`);
        if (!response.ok) throw new Error(`Failed to fetch category images: ${category}`);

        const data = await response.json();
        this.cache.set(cacheKey, data);
        return data;
    }

    /**
     * Get image statistics
     */
    async getStats() {
        if (this.imageMap) return this.imageMap;
        return this.initialize();
    }

    /**
     * Preload images
     */
    async preloadImages(imageUrls) {
        return Promise.allSettled(
            imageUrls.map(url => this._preloadImage(url))
        );
    }

    /**
     * Get optimized image URL with parameters
     */
    getOptimizedImageUrl(imageUrl, options = {}) {
        const {
            width,
            height,
            quality = 'auto',
            format = 'webp'
        } = options;

        // If using CDN, add optimization parameters
        if (imageUrl.includes('cloudinary') || imageUrl.includes('cdn')) {
            const params = [];
            if (width) params.push(`w_${width}`);
            if (height) params.push(`h_${height}`);
            params.push(`q_${quality}`);
            params.push(`f_${format}`);

            // Return optimized URL (implementation depends on CDN)
            return imageUrl;
        }

        return imageUrl;
    }

    /**
     * Create a lazy-loadable image element
     */
    createLazyImage(src, options = {}) {
        const {
            alt = '',
            className = '',
            width,
            height,
            placeholder = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23f0f0f0" width="400" height="300"/%3E%3C/svg%3E'
        } = options;

        const img = new Image();
        img.className = `lazy-image ${className}`;
        img.alt = alt;
        if (width) img.width = width;
        if (height) img.height = height;

        // Intersection Observer for lazy loading
        if ('IntersectionObserver' in window) {
            img.src = placeholder;
            img.dataset.src = src;

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const image = entry.target;
                        image.src = image.dataset.src;
                        image.removeAttribute('data-src');
                        observer.unobserve(image);
                    }
                });
            });

            observer.observe(img);
        } else {
            img.src = src;
        }

        return img;
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Get cache statistics
     */
    getCacheStats() {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys()),
            totalSize: Array.from(this.cache.values()).reduce((sum, val) => sum + JSON.stringify(val).length, 0)
        };
    }

    // Private methods

    async _fetchPlaceImages(placeId, options = {}) {
        try {
            const response = await fetch(`/api/images/place/${placeId}`);
            if (!response.ok) throw new Error(`Failed to fetch images for place ${placeId}`);
            return response.json();
        } catch (error) {
            console.error(`Error fetching images for place ${placeId}:`, error);
            return { success: false, images: [], error: error.message };
        }
    }

    async _preloadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            img.src = url;
        });
    }
}

// Export singleton instance
export const imageLoader = new OptimizedImageLoader();

export default OptimizedImageLoader;
