import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook to fetch dataset images with pagination and filtering
 */
export function useDatasetImages() {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        pageSize: 20,
        totalCount: 0
    });
    const [summary, setSummary] = useState({});
    const cacheRef = useRef(new Map());

    const fetchImages = useCallback(async (page = 1, category = null, search = null) => {
        const cacheKey = `${page}-${category}-${search}`;

        // Return from cache if available
        if (cacheRef.current.has(cacheKey)) {
            const cached = cacheRef.current.get(cacheKey);
            setImages(cached.images);
            setPagination(cached.pagination);
            setSummary(cached.summary);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const params = new URLSearchParams({
                page,
                limit: 20
            });

            if (category) params.append('category', category);
            if (search) params.append('search', search);

            const response = await fetch(`/api/dataset/images?${params}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data.success) {
                setImages(data.data);
                setPagination(data.pagination);
                setSummary(data.summary);

                // Cache the result
                cacheRef.current.set(cacheKey, {
                    images: data.data,
                    pagination: data.pagination,
                    summary: data.summary
                });

                // Limit cache size
                if (cacheRef.current.size > 10) {
                    const firstKey = cacheRef.current.keys().next().value;
                    cacheRef.current.delete(firstKey);
                }
            }
        } catch (err) {
            console.error('Error fetching images:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const clearCache = useCallback(() => {
        cacheRef.current.clear();
    }, []);

    return {
        images,
        loading,
        error,
        pagination,
        summary,
        fetchImages,
        clearCache
    };
}

/**
 * Custom hook for lazy loading images
 */
export function useLazyImage(ref) {
    const [isVisible, setIsVisible] = useState(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (!ref?.current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(entry.target);
                }
            },
            { threshold: 0.1, rootMargin: '50px' }
        );

        observer.observe(ref.current);

        return () => {
            observer.disconnect();
        };
    }, [ref]);

    return { isVisible, hasError, setHasError };
}

/**
 * Hook for managing image search and filters
 */
export function useImageFilter() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    return {
        searchTerm,
        setSearchTerm,
        debouncedSearch,
        selectedCategory,
        setSelectedCategory
    };
}
