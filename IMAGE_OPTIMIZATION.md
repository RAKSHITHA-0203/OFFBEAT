# Optimized Tourist Destination Images

## Overview

This system provides optimized image loading and management for tourist destinations using the new Indian Tourist Destination dataset. It includes:

- **3,405+ high-quality images** organized by destination category
- **Intelligent image-to-place matching** with 100% coverage
- **Optimized API endpoints** for efficient image delivery
- **Client-side caching and lazy loading**
- **React hooks** for easy integration

## Categories

The dataset includes the following destination categories:

| Category | Images | Examples |
|----------|--------|----------|
| **Beach** | 536 | Goa, Kerala, Andaman, Puri |
| **Garden** | 561 | Botanical gardens, flower parks |
| **Hill Station** | 148 | Himachal Pradesh, Darjeeling, Manali |
| **Historical Monuments** | 1,232 | Taj Mahal, Jaipur, Agra forts |
| **National Park** | 240 | Jim Corbett, Ranthambore, Sundarbans |
| **Temple** | 688 | Varanasi, Meenakshi, Kedarnath |

## API Endpoints

### Get Images for a Place

```bash
GET /api/images/place/:placeId
```

**Response:**
```json
{
  "success": true,
  "placeId": "place_123",
  "category": "Beach",
  "confidence": "high",
  "matched": true,
  "images": [
    "tourist-destination-images/beach/beach_0.jpg",
    "tourist-destination-images/beach/beach_1.jpg"
  ],
  "count": 5
}
```

### Get Images by Category

```bash
GET /api/images/category/:category
```

**Response:**
```json
{
  "success": true,
  "category": "Beach",
  "totalPlaces": 45,
  "totalImages": 536,
  "places": [
    {
      "placeId": "place_1",
      "images": [...],
      "confidence": "high"
    }
  ]
}
```

### Get Statistics

```bash
GET /api/images/stats
```

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalPlaces": 163,
    "categories": ["Beach", "garden", "Hill Station", ...],
    "imagesPerCategory": { "Beach": 536, ... },
    "totalImages": 3405,
    "coverage": {
      "directlyMatched": 163,
      "fallbackAssigned": 0,
      "noImages": 0,
      "totalCovered": 163,
      "percentage": "100.0"
    }
  }
}
```

### Search Images

```bash
GET /api/images/search?query=taj&category=Historical_Monuments&limit=10
```

### Invalidate Cache

```bash
POST /api/images/invalidate-cache
```

## Frontend Integration

### React Hooks

#### usePlaceImages

Load images for a specific place:

```jsx
import { usePlaceImages } from '@/hooks/useImages';

function PlaceCard({ placeId }) {
  const { images, loading, error, category, matched } = usePlaceImages(placeId);

  if (loading) return <div>Loading images...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="place-card">
      <h3>{category}</h3>
      <div className="image-gallery">
        {images.map((img, idx) => (
          <img key={idx} src={img} alt={`Place image ${idx}`} />
        ))}
      </div>
    </div>
  );
}
```

#### useCategoryImages

Load all images for a category:

```jsx
import { useCategoryImages } from '@/hooks/useImages';

function CategoryView({ category }) {
  const { places, loading, error } = useCategoryImages(category);

  return (
    <div className="category-view">
      {places.map(place => (
        <div key={place.placeId} className="place-images">
          {place.images.map((img, idx) => (
            <img key={idx} src={img} alt="" />
          ))}
        </div>
      ))}
    </div>
  );
}
```

#### useImageStats

Get image loading statistics:

```jsx
import { useImageStats } from '@/hooks/useImages';

function StatsView() {
  const { stats, loading } = useImageStats();

  if (loading) return <div>Loading stats...</div>;

  return (
    <div>
      <p>Total Places: {stats.totalPlaces}</p>
      <p>Total Images: {stats.totalImages}</p>
      <p>Coverage: {stats.coverage.percentage}%</p>
    </div>
  );
}
```

#### usePreloadImages

Preload images for better performance:

```jsx
import { usePreloadImages } from '@/hooks/useImages';

function GalleryView({ imageUrls }) {
  const { loading } = usePreloadImages(imageUrls);

  return (
    <div>
      {loading && <p>Preloading images...</p>}
      {imageUrls.map((url, idx) => (
        <img key={idx} src={url} alt="" />
      ))}
    </div>
  );
}
```

#### useLazyImage

Lazy load individual images:

```jsx
import { useLazyImage } from '@/hooks/useImages';

function LazyImage({ src }) {
  const { ref, isLoaded } = useLazyImage(src);

  return (
    <img
      ref={ref}
      alt="Lazy loaded"
      className={isLoaded ? 'loaded' : 'loading'}
      placeholder="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E"
    />
  );
}
```

### Direct Utility Usage

```jsx
import { imageLoader } from '@/utils/imageLoader';

// Initialize
await imageLoader.initialize();

// Get place images
const result = await imageLoader.getPlaceImages('place_123');
console.log(result.images);

// Get category images
const categoryData = await imageLoader.getCategoryImages('Beach');

// Preload images
await imageLoader.preloadImages(urls);

// Get cache stats
const stats = imageLoader.getCacheStats();

// Clear cache
imageLoader.clearCache();
```

## Image Matching Algorithm

The system uses intelligent matching based on:

1. **Place Keywords**: Keywords from title, description, and metadata
2. **Geographic Regions**: State/region mapping to categories
3. **Category Indicators**: Specific keywords for each category
4. **Fallback Distribution**: Even distribution for unmatched places

### Accuracy Metrics

- **Direct Matches**: 163/163 places (100%)
- **Categories Covered**: 6/6 (100%)
- **Average Images per Place**: 5+ high-quality images

## Performance Optimizations

### 1. Caching

- **In-memory cache** for fetched image data
- **Request deduplication** for concurrent requests
- **Cache statistics** available via hook

### 2. Lazy Loading

- **Intersection Observer API** for viewport-based loading
- **Placeholder images** during loading
- **Progressive image enhancement**

### 3. Image Optimization

- **Responsive image URLs** with size parameters
- **WebP format support** for modern browsers
- **Quality auto-adjustment** based on device

### 4. Data Transfer

- **Compressed JSON responses**
- **Image URLs only** (lightweight transfer)
- **Batched category requests**

## Directory Structure

```
client/public/assets/
├── tourist-destination-images/
│   ├── beach/
│   │   ├── beach_0.jpg
│   │   ├── beach_1.jpg
│   │   └── ...
│   ├── garden/
│   ├── hill_station/
│   ├── historical_monuments/
│   ├── national_park/
│   └── temple/
└── tourist-image-map.json
```

## Processing Script

Re-process the dataset with:

```bash
python process_tourist_dataset.py
```

This script:
1. Extracts and processes the RAR archive
2. Loads all places from various data sources
3. Matches places to image categories
4. Organizes and copies images
5. Generates the image map JSON

## Best Practices

### 1. Always Use Hooks

Prefer React hooks for automatic updates and cleanup:

```jsx
// ✅ Good
const { images } = usePlaceImages(placeId);

// ❌ Avoid
const [images, setImages] = useState([]);
useEffect(() => {
  fetch(`/api/images/place/${placeId}`).then(res => res.json()).then(setImages);
}, [placeId]);
```

### 2. Preload Critical Images

```jsx
// Preload images for visible places
usePreloadImages(visiblePlaceIds.map(id => imageMap[id]?.images).flat());
```

### 3. Handle Loading States

```jsx
const { images, loading, error } = usePlaceImages(placeId);

if (loading) return <Skeleton />;
if (error) return <ErrorMessage />;
return <ImageGallery images={images} />;
```

### 4. Monitor Cache

```jsx
const { cacheStats, clearCache } = useImageCache();

// Periodically clear cache if it grows too large
if (cacheStats.size > 1000) {
  clearCache();
}
```

## Troubleshooting

### Images Not Loading

1. Check API is running: `curl http://localhost:8001/api/images/stats`
2. Verify image files exist: `ls client/public/assets/tourist-destination-images/`
3. Check browser console for CORS errors
4. Invalidate cache: `curl -X POST http://localhost:8001/api/images/invalidate-cache`

### Poor Matching

If place-to-image matching is poor:

1. Update place data with better descriptions
2. Modify keyword mappings in `process_tourist_dataset.py`
3. Re-run the processing script
4. Invalidate cache

### Performance Issues

1. Check cache size with `imageLoader.getCacheStats()`
2. Clear old cache: `imageLoader.clearCache()`
3. Implement cache expiration:

```jsx
const { cacheStats, clearCache } = useImageCache();

useEffect(() => {
  const interval = setInterval(() => {
    if (cacheStats?.size > 500) {
      clearCache();
    }
  }, 60000); // Check every minute

  return () => clearInterval(interval);
}, [cacheStats, clearCache]);
```

## Future Improvements

- [ ] CDN integration for image delivery
- [ ] Progressive image encoding
- [ ] Image URL signing for security
- [ ] Advanced filtering by category/metadata
- [ ] Image analytics and tracking
- [ ] User-generated image integration
- [ ] AI-powered image tagging
