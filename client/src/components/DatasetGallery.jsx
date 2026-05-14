import { useEffect, useState } from 'react';
import ImageCard from './ImageCard';
import { useDatasetImages, useImageFilter } from '../hooks/useDataset';
import '../styles/DatasetGallery.css';

/**
 * DatasetGallery component - Main gallery for displaying dataset images
 */
function DatasetGallery() {
    const {
        images,
        loading,
        error,
        pagination,
        summary,
        fetchImages,
        clearCache
    } = useDatasetImages();

    const {
        searchTerm,
        setSearchTerm,
        debouncedSearch,
        selectedCategory,
        setSelectedCategory
    } = useImageFilter();

    const [categories, setCategories] = useState([]);
    const [stats, setStats] = useState(null);
    const [loadedImages, setLoadedImages] = useState(new Set());
    const [failedImages, setFailedImages] = useState(new Set());

    // Fetch categories on mount
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch('/api/dataset/categories');
                const data = await response.json();
                if (data.success) {
                    setCategories(data.categories);
                }
            } catch (err) {
                console.error('Error fetching categories:', err);
            }
        };

        fetchCategories();
    }, []);

    // Fetch stats on mount
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch('/api/dataset/stats');
                const data = await response.json();
                if (data.success) {
                    setStats(data.stats);
                }
            } catch (err) {
                console.error('Error fetching stats:', err);
            }
        };

        fetchStats();
    }, []);

    // Fetch images when filters or page changes
    useEffect(() => {
        fetchImages(1, selectedCategory, debouncedSearch);
        setLoadedImages(new Set());
        setFailedImages(new Set());
    }, [debouncedSearch, selectedCategory, fetchImages]);

    const handleImageLoad = (imageId) => {
        setLoadedImages(prev => new Set(prev).add(imageId));
    };

    const handleImageError = (imageId) => {
        setFailedImages(prev => new Set(prev).add(imageId));
    };

    const handleCategoryChange = (category) => {
        setSelectedCategory(selectedCategory === category ? null : category);
    };

    const handlePageChange = (newPage) => {
        fetchImages(newPage, selectedCategory, debouncedSearch);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setSelectedCategory(null);
        clearCache();
    };

    return (
        <div className="dataset-gallery">
            {/* Header */}
            <div className="gallery-header">
                <h1>📸 Tourist Destination Images Dataset</h1>
                <p className="subtitle">
                    Browse {stats?.stats?.totalImages || 0} high-quality images from Indian tourist destinations
                </p>
            </div>

            {/* Stats */}
            {stats && (
                <div className="gallery-stats">
                    <div className="stat-card">
                        <div className="stat-value">{stats.stats.totalImages}</div>
                        <div className="stat-label">Total Images</div>
                    </div>
                    {Object.entries(stats.stats.categories).map(([category, count]) => (
                        <div key={category} className="stat-card">
                            <div className="stat-value">{count}</div>
                            <div className="stat-label">{category}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Search Bar */}
            <div className="gallery-controls">
                <div className="search-container">
                    <input
                        type="text"
                        placeholder="🔍 Search images by name or category..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    {searchTerm && (
                        <button className="clear-search" onClick={() => setSearchTerm('')}>
                            ✕
                        </button>
                    )}
                </div>

                {/* Category Filters */}
                <div className="category-filters">
                    <div className="filters-label">Categories:</div>
                    <div className="filters-list">
                        {categories.map(category => (
                            <button
                                key={category.folder}
                                className={`category-btn ${selectedCategory === category.folder ? 'active' : ''}`}
                                onClick={() => handleCategoryChange(category.folder)}
                            >
                                {category.label}
                                <span className="count">({category.count})</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="action-buttons">
                    {(searchTerm || selectedCategory) && (
                        <button className="btn-clear" onClick={handleClearFilters}>
                            🔄 Clear Filters
                        </button>
                    )}
                </div>
            </div>

            {/* Results Info */}
            <div className="results-info">
                <span className="result-count">
                    Showing {images.length > 0 ? pagination.pageSize * (pagination.currentPage - 1) + 1 : 0}
                    {' '}
                    to{' '}
                    {Math.min(pagination.pageSize * pagination.currentPage, pagination.totalCount)}
                    {' '}
                    of{' '}
                    <strong>{pagination.totalCount}</strong> images
                </span>
                {loadedImages.size > 0 && (
                    <span className="loaded-count">
                        ✓ {loadedImages.size} loaded
                        {failedImages.size > 0 && ` · ⚠️ ${failedImages.size} failed`}
                    </span>
                )}
            </div>

            {/* Error Display */}
            {error && (
                <div className="error-message">
                    ❌ <strong>Error:</strong> {error}
                </div>
            )}

            {/* Loading State */}
            {loading && images.length === 0 && (
                <div className="loading-container">
                    <div className="spinner" />
                    <p>Loading images...</p>
                </div>
            )}

            {/* Images Grid */}
            <div className="images-grid">
                {images.length > 0 ? (
                    images.map(image => (
                        <ImageCard
                            key={image.id}
                            image={image}
                            onImageLoad={handleImageLoad}
                            onImageError={handleImageError}
                        />
                    ))
                ) : (
                    !loading && (
                        <div className="no-results">
                            <p>🔍 No images found</p>
                            <small>Try adjusting your search or filters</small>
                        </div>
                    )
                )}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
                <div className="pagination">
                    <button
                        className="btn-prev"
                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                        disabled={!pagination.hasPreviousPage}
                    >
                        ← Previous
                    </button>

                    <div className="page-info">
                        Page <strong>{pagination.currentPage}</strong> of{' '}
                        <strong>{pagination.totalPages}</strong>
                    </div>

                    <button
                        className="btn-next"
                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                        disabled={!pagination.hasNextPage}
                    >
                        Next →
                    </button>
                </div>
            )}

            {/* Footer */}
            <div className="gallery-footer">
                <p>✨ Dataset Statistics</p>
                <ul>
                    {stats && Object.entries(stats.stats.categories).map(([category, count]) => (
                        <li key={category}>
                            <strong>{category}:</strong> {count} images
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default DatasetGallery;
