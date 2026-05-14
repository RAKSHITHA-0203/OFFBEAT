# Quick Reference Guide - Image Optimization System

## 🎯 At a Glance

- **3,405 images** from Indian Tourist Destination dataset
- **100% coverage** for 163 places
- **6 categories**: Beach, Garden, Hill Station, Monuments, Parks, Temples
- **Smart API** with caching and lazy loading
- **React hooks** for easy integration

## 🔌 API Quick Reference

```javascript
// Get stats
fetch('/api/images/stats').then(r => r.json())

// Get place images
fetch('/api/images/place/place_123').then(r => r.json())

// Get category
fetch('/api/images/category/Beach').then(r => r.json())

// Invalidate cache
fetch('/api/images/invalidate-cache', { method: 'POST' })
```

## ⚛️ React Hooks Quick Reference

### Load Place Images
```jsx
const { images, loading, error } = usePlaceImages(placeId);
// Returns: images[], loading bool, error string, category, matched bool
```

### Load Category
```jsx
const { places, loading, error } = useCategoryImages('Beach');
// Returns: places[], loading bool, error string
```

### Get Stats
```jsx
const { stats, loading } = useImageStats();
// Returns: stats{totalPlaces, categories[], images...}, loading bool
```

### Preload Images
```jsx
usePreloadImages(imageUrls);
// Preloads all images in background
```

### Lazy Load Image
```jsx
const { ref, isLoaded } = useLazyImage(src);
// <img ref={ref} /> - loads when visible
```

### Manage Cache
```jsx
const { cacheStats, clearCache } = useImageCache();
// cacheStats{size, keys[], totalSize}
```

## 📂 Directory Structure

```
tourist-destination-images/
├── beach/                    (536 images)
├── garden/                   (561 images)
├── hill_station/            (148 images)
├── historical_monuments/    (1,232 images)
├── national_park/           (240 images)
└── temple/                  (688 images)
```

## 💾 Image Map Structure

```json
{
  "places_count": 163,
  "categories": ["Beach", "garden", ...],
  "images_per_category": { "Beach": 536, ... },
  "place_mappings": {
    "place_id": {
      "category": "Beach",
      "images": ["path/to/image1.jpg", ...],
      "matched": true,
      "confidence": "high"
    }
  }
}
```

## 🚀 Integration Patterns

### Pattern 1: Simple Gallery
```jsx
function PlaceGallery({ placeId }) {
  const { images, loading } = usePlaceImages(placeId);
  return loading ? <Spinner/> : 
         <div>{images.map(img => <img src={img}/>)}</div>;
}
```

### Pattern 2: Category Browser
```jsx
function CategoryBrowser({ category }) {
  const { places } = useCategoryImages(category);
  return places.map(p => <ImageGrid images={p.images}/>);
}
```

### Pattern 3: Lazy Loaded Images
```jsx
function LazyGallery({ imageUrls }) {
  return imageUrls.map(url => <LazyImg src={url}/>);
}

function LazyImg({ src }) {
  const { ref, isLoaded } = useLazyImage(src);
  return <img ref={ref} className={isLoaded ? 'loaded' : ''}/>
}
```

### Pattern 4: With Caching
```jsx
function AppInit() {
  const { stats } = useImageStats();
  const { cacheStats, clearCache } = useImageCache();
  
  useEffect(() => {
    if (cacheStats.size > 1000) clearCache();
  }, [cacheStats]);
  
  return <App/>;
}
```

## 🔍 Common Tasks

### Show images for a place
```jsx
<PlaceGallery placeId="place_123"/>
// Uses: usePlaceImages hook
```

### Browse by category
```jsx
<CategoryView category="Beach"/>
// Uses: useCategoryImages hook
```

### Display with loading state
```jsx
const { images, loading, error } = usePlaceImages(id);
if (loading) return <Skeleton/>;
if (error) return <Error msg={error}/>;
return <Images items={images}/>;
```

### Preload before showing
```jsx
useEffect(() => {
  if (visibleIds) {
    const urls = visibleIds.flatMap(id => imageMap[id]?.images || []);
    preload(urls);
  }
}, [visibleIds]);
```

## ⚙️ Configuration

### Image Map Location
```
client/public/assets/tourist-image-map.json
```

### Image Directory
```
client/public/assets/tourist-destination-images/
```

### API Base
```
/api/images/
```

## 🐛 Troubleshooting

### Images not loading?
1. Check API: `curl /api/images/stats`
2. Check path: `ls client/public/assets/tourist-destination-images/`
3. Clear cache: `POST /api/images/invalidate-cache`

### Wrong category?
1. Check place data has good descriptions
2. Run: `python process_tourist_dataset.py`
3. Invalidate cache

### Performance issues?
1. Check cache size: `imageLoader.getCacheStats()`
2. Clear if needed: `imageLoader.clearCache()`
3. Use lazy loading: `useLazyImage(src)`

## 📊 Stats

- **Extracted**: ✅ 3,405 images
- **Matched**: ✅ 163/163 places
- **Categories**: ✅ 6/6 covered
- **Coverage**: ✅ 100%
- **API**: ✅ 5 endpoints
- **Hooks**: ✅ 6 React hooks
- **Performance**: ✅ Caching + Lazy Loading

## 📚 Full Docs

For complete documentation, see:
- `IMAGE_OPTIMIZATION.md` - Full API & usage docs
- `OPTIMIZATION_SUMMARY.md` - Implementation summary
- `process_tourist_dataset.py` - Data processing script

---

**Status**: Production Ready ✅
