const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Dataset categories mapping
const DATASET_CATEGORIES = {
    'Beach': 'Beach',
    'garden': 'Garden',
    'Hill Station': 'Hill Station',
    'Historical Monuments': 'Historical Monuments',
    'National_park': 'National Park',
    'Temple': 'Temple'
};

const DATASET_PATH = path.join(__dirname, '../../dataset/Indian Tourist destination/train_set');

/**
 * GET /api/dataset/images
 * Get all images from dataset with metadata
 */
router.get('/images', (req, res) => {
    try {
        const { category, search, page = 1, limit = 20 } = req.query;
        const allImages = [];

        // Read all categories
        Object.entries(DATASET_CATEGORIES).forEach(([folderName, categoryLabel]) => {
            const categoryPath = path.join(DATASET_PATH, folderName);

            if (fs.existsSync(categoryPath)) {
                const files = fs.readdirSync(categoryPath);

                files.forEach(file => {
                    if (/\.(jpg|jpeg|png|gif)$/i.test(file)) {
                        allImages.push({
                            id: `${folderName}-${file}`,
                            name: file.replace(/\.[^/.]+$/, ''), // Remove extension
                            filename: file,
                            category: categoryLabel,
                            categoryFolder: folderName,
                            url: `/dataset/${folderName}/${file}`,
                            description: `${categoryLabel} - ${file.replace(/\.[^/.]+$/, '')}`
                        });
                    }
                });
            }
        });

        // Filter by category
        let filtered = allImages;
        if (category) {
            filtered = allImages.filter(img =>
                img.categoryFolder.toLowerCase() === category.toLowerCase()
            );
        }

        // Filter by search term
        if (search) {
            const searchLower = search.toLowerCase();
            filtered = filtered.filter(img =>
                img.name.toLowerCase().includes(searchLower) ||
                img.category.toLowerCase().includes(searchLower)
            );
        }

        // Pagination
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.max(1, Math.min(100, parseInt(limit)));
        const totalCount = filtered.length;
        const totalPages = Math.ceil(totalCount / limitNum);
        const startIdx = (pageNum - 1) * limitNum;
        const paginatedImages = filtered.slice(startIdx, startIdx + limitNum);

        res.json({
            success: true,
            data: paginatedImages,
            pagination: {
                currentPage: pageNum,
                totalPages,
                pageSize: limitNum,
                totalCount,
                hasNextPage: pageNum < totalPages,
                hasPreviousPage: pageNum > 1
            },
            summary: {
                totalImages: allImages.length,
                categories: Object.values(DATASET_CATEGORIES),
                imagesPerCategory: Object.entries(DATASET_CATEGORIES).reduce((acc, [folder, label]) => {
                    const categoryPath = path.join(DATASET_PATH, folder);
                    const count = fs.existsSync(categoryPath)
                        ? fs.readdirSync(categoryPath).filter(f => /\.(jpg|jpeg|png|gif)$/i.test(f)).length
                        : 0;
                    acc[label] = count;
                    return acc;
                }, {})
            }
        });
    } catch (error) {
        console.error('Error fetching dataset images:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch images',
            message: error.message
        });
    }
});

/**
 * GET /api/dataset/categories
 * Get all available categories
 */
router.get('/categories', (req, res) => {
    try {
        const categories = [];

        Object.entries(DATASET_CATEGORIES).forEach(([folder, label]) => {
            const categoryPath = path.join(DATASET_PATH, folder);
            if (fs.existsSync(categoryPath)) {
                const files = fs.readdirSync(categoryPath);
                const imageCount = files.filter(f => /\.(jpg|jpeg|png|gif)$/i.test(f)).length;

                if (imageCount > 0) {
                    categories.push({
                        label,
                        folder,
                        count: imageCount
                    });
                }
            }
        });

        res.json({
            success: true,
            categories,
            total: categories.reduce((sum, cat) => sum + cat.count, 0)
        });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch categories'
        });
    }
});

/**
 * GET /api/dataset/stats
 * Get dataset statistics
 */
router.get('/stats', (req, res) => {
    try {
        const stats = {
            totalImages: 0,
            categories: {},
            lastUpdated: new Date().toISOString()
        };

        Object.entries(DATASET_CATEGORIES).forEach(([folder, label]) => {
            const categoryPath = path.join(DATASET_PATH, folder);
            if (fs.existsSync(categoryPath)) {
                const files = fs.readdirSync(categoryPath);
                const imageCount = files.filter(f => /\.(jpg|jpeg|png|gif)$/i.test(f)).length;
                stats.categories[label] = imageCount;
                stats.totalImages += imageCount;
            }
        });

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        console.error('Error fetching dataset stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
});

module.exports = router;
