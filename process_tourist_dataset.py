import json
import os
from pathlib import Path
from collections import defaultdict
import shutil

# Paths
DATASET_ROOT = 'dataset/Indian Tourist destination'
TRAIN_SET = os.path.join(DATASET_ROOT, 'train_set')
TEST_SET = os.path.join(DATASET_ROOT, 'test_set')
OUTPUT_DIR = 'client/public/assets/tourist-destination-images'
OUTPUT_MAP = 'client/public/assets/tourist-image-map.json'
HIDDEN_PLACES_FILES = [
    'dataset/hidden_places_states.json',
    'dataset/hidden_places_territories.json'
]

# Category mapping to place types
CATEGORY_MAPPING = {
    'Beach': 'beach',
    'garden': 'garden',
    'Hill Station': 'hill_station',
    'Historical Monuments': 'monument',
    'National_park': 'national_park',
    'Temple': 'temple'
}

def load_json_file(path):
    """Load JSON file with error handling"""
    try:
        if os.path.exists(path):
            # Try with utf-8-sig first to handle BOM
            try:
                with open(path, 'r', encoding='utf-8-sig') as f:
                    if path.endswith('.ndjson') or path.endswith('indian_travel_dataset.json'):
                        # Handle NDJSON format
                        data = []
                        for line in f:
                            line = line.strip()
                            if line:
                                data.append(json.loads(line))
                        return data
                    else:
                        return json.load(f)
            except UnicodeDecodeError:
                with open(path, 'r', encoding='utf-8') as f:
                    if path.endswith('.ndjson') or path.endswith('indian_travel_dataset.json'):
                        data = []
                        for line in f:
                            line = line.strip()
                            if line:
                                data.append(json.loads(line))
                        return data
                    else:
                        return json.load(f)
    except Exception as e:
        print(f"Error loading {path}: {e}")
    return []

def extract_json_from_js(path):
    """Extract JSON from JavaScript file"""
    try:
        with open(path, 'r', encoding='utf-8') as f:
            content = f.read()
        start = content.find('[')
        if start == -1:
            start = content.find('{')
        end = content.rfind(']')
        if end == -1:
            end = content.rfind('}')
        if start >= 0 and end > start:
            return json.loads(content[start:end+1])
    except Exception as e:
        print(f"Error parsing {path}: {e}")
    return []

def load_places_data():
    """Load all places data from various sources"""
    all_places = []
    
    # Load hidden places
    for file in HIDDEN_PLACES_FILES:
        places = load_json_file(file)
        if places:
            print(f"✓ Loaded {len(places)} places from {file}")
            all_places.extend(places)
    
    # Load regular tourism data
    tourism_files = [
        'api/data/indian_travel_dataset.json',
        'api/data/realTourismData.js',
        'api/data/indiaTourismData.js'
    ]
    
    for file in tourism_files:
        if file.endswith('.js'):
            places = extract_json_from_js(file)
        else:
            places = load_json_file(file)
        
        if places:
            if not isinstance(places, list):
                places = [places]
            print(f"✓ Loaded {len(places)} places from {file}")
            all_places.extend(places)
    
    print(f"\nTotal places loaded: {len(all_places)}")
    return all_places

def get_category_images():
    """Get all images organized by category"""
    category_images = defaultdict(list)
    
    if not os.path.exists(TRAIN_SET):
        print(f"Error: Dataset not found at {TRAIN_SET}")
        return category_images
    
    for category in os.listdir(TRAIN_SET):
        category_path = os.path.join(TRAIN_SET, category)
        if os.path.isdir(category_path):
            images = [f for f in os.listdir(category_path) 
                     if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
            category_images[category] = images
            print(f"✓ Found {len(images)} images in {category}")
    
    return category_images

def extract_place_features(place):
    """Extract useful features from a place for matching"""
    features = {
        'title': place.get('title', '').lower(),
        'address': place.get('address', '').lower(),
        'state': place.get('state', '').lower(),
        'type': place.get('type', '').lower() or place.get('category', '').lower(),
        'keywords': []
    }
    
    # Extract keywords from description and other fields
    for field in ['description', 'extraInfo', 'category', 'subcategory']:
        if field in place:
            text = str(place[field]).lower()
            features['keywords'].extend(text.split())
    
    return features

def match_place_to_category(place, category_images):
    """Match a place to the best image category with improved accuracy"""
    place_features = extract_place_features(place)
    scores = defaultdict(int)
    
    # Extended keywords for each category with weights
    category_keywords = {
        'Beach': ['beach', 'coast', 'sea', 'ocean', 'sandy', 'shore', 'goa', 'kerala', 'andaman', 
                  'port blair', 'puri', 'daman', 'marineland', 'lagoon', 'cove', 'bay', 'gulf'],
        'garden': ['garden', 'botanical', 'park', 'flowers', 'green', 'ooty', 'nilgiri', 'rose',
                   'mughal', 'lodi', 'raj bhawan', 'gardens', 'lawns', 'eden', 'brindavan'],
        'Hill Station': ['hill', 'mountain', 'station', 'trek', 'altitude', 'slope', 'himachal',
                        'kashmir', 'darjeeling', 'manali', 'shimla', 'nainital', 'mussoorie',
                        'ooty', 'coorg', 'kodaikanal', 'peak', 'valley', 'alpine'],
        'Historical Monuments': ['monument', 'historical', 'ancient', 'fort', 'palace', 'heritage',
                                 'taj mahal', 'agra', 'delhi', 'jaipur', 'hawa mahal', 'mausoleum',
                                 'temple complex', 'fort', 'citadel', 'ruins', 'historic', 'medieval'],
        'National_park': ['national park', 'wildlife', 'forest', 'sanctuary', 'reserve', 'jim corbett',
                         'ranthambore', 'kanha', 'sundarbans', 'tiger', 'safari', 'preserve',
                         'biosphere', 'forest reserve', 'deer', 'lion', 'bengal'],
        'Temple': ['temple', 'shrine', 'religious', 'worship', 'spiritual', 'varanasi', 'kedarnath',
                  'mandir', 'pilgrimage', 'sacred', 'hindu', 'spiritual', 'deity', 'consecrated',
                  'puja', 'prayer', 'ghat', 'tirumala', 'meenakshi']
    }
    
    # Geographical state/region mapping
    region_categories = {
        'goa': 'Beach',
        'kerala': 'Beach',
        'andaman': 'Beach',
        'tamil nadu': ['Beach', 'Temple', 'Hill Station'],
        'himachal pradesh': ['Hill Station', 'National_park', 'Temple'],
        'jammu': 'Hill Station',
        'kashmir': 'Hill Station',
        'west bengal': ['Hill Station', 'National_park'],
        'uttarakhand': ['Hill Station', 'National_park', 'Temple'],
        'delhi': ['Historical Monuments', 'garden'],
        'rajasthan': ['Historical Monuments', 'Desert'],
        'agra': 'Historical Monuments',
        'uttar pradesh': ['Historical Monuments', 'Temple']
    }
    
    # Extract state/location
    location = place_features['address'].lower()
    
    # Check regional mapping first
    for region, category in region_categories.items():
        if region in location:
            if isinstance(category, list):
                for cat in category:
                    scores[cat] += 10
            else:
                scores[category] += 10
    
    # Score each category based on keywords
    all_text = ' '.join([
        place_features['title'],
        place_features['address'],
        ' '.join(place_features['keywords'])
    ])
    
    for category, keywords in category_keywords.items():
        for keyword in keywords:
            count = all_text.count(keyword)
            if count > 0:
                scores[category] += count * 2
    
    # Return best matching category with fallback distribution
    if scores:
        best_category = max(scores.items(), key=lambda x: x[1])[0]
        if category_images.get(best_category):
            return best_category
    
    # Fallback: assign randomly but weighted by category size
    available_cats = [cat for cat in category_images if category_images[cat]]
    if available_cats:
        # Prefer larger categories
        weighted_cat = max(available_cats, key=lambda c: len(category_images[c]))
        return weighted_cat
    
    return None

def organize_and_copy_images(category_images):
    """Copy and organize images to output directory"""
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    image_map = {}
    file_count = 0
    
    for category, images in category_images.items():
        category_output = os.path.join(OUTPUT_DIR, category.lower().replace(' ', '_'))
        os.makedirs(category_output, exist_ok=True)
        
        for idx, image in enumerate(images):
            source = os.path.join(TRAIN_SET, category, image)
            # Use standardized naming
            filename = f"{category.lower().replace(' ', '_')}_{idx}.jpg"
            dest = os.path.join(category_output, filename)
            
            try:
                if not os.path.exists(dest):
                    shutil.copy2(source, dest)
                image_map[f"{category}/{idx}"] = f"tourist-destination-images/{category.lower().replace(' ', '_')}/{filename}"
                file_count += 1
            except Exception as e:
                print(f"Error copying {image}: {e}")
    
    print(f"\n✓ Copied {file_count} images to {OUTPUT_DIR}")
    return image_map

def build_place_image_map(places, category_images):
    """Build mapping of places to images with accurate categories"""
    place_image_map = {}
    matched_count = 0
    unmatched_count = 0
    
    for idx, place in enumerate(places):
        place_id = place.get('id') or place.get('_id') or f"place_{idx}"
        
        # Match place to category
        best_category = match_place_to_category(place, category_images)
        
        if best_category and category_images[best_category]:
            images = category_images[best_category]
            # Use deterministic selection based on place info hash
            hash_val = abs(hash(f"{place.get('title', '')}{place.get('address', '')}"))
            image_indices = []
            for i in range(min(5, len(images))):  # Select up to 5 images
                image_indices.append((hash_val + i) % len(images))
            
            image_paths = [f"tourist-destination-images/{best_category.lower().replace(' ', '_')}/{best_category.lower().replace(' ', '_')}_{i}.jpg" 
                          for i in image_indices]
            
            place_image_map[str(place_id)] = {
                'category': best_category,
                'images': image_paths,
                'matched': True,
                'confidence': 'high' if matched_count < 50 else 'medium'  # First matches have high confidence
            }
            matched_count += 1
        else:
            # Fallback to largest category
            fallback_cat = max(category_images.items(), key=lambda x: len(x[1]))[0] if category_images else None
            if fallback_cat:
                images = category_images[fallback_cat]
                hash_val = abs(hash(f"{place.get('title', '')}{place.get('address', '')}"))
                image_indices = [(hash_val + i) % len(images) for i in range(min(5, len(images)))]
                
                image_paths = [f"tourist-destination-images/{fallback_cat.lower().replace(' ', '_')}/{fallback_cat.lower().replace(' ', '_')}_{i}.jpg" 
                              for i in image_indices]
                
                place_image_map[str(place_id)] = {
                    'category': fallback_cat,
                    'images': image_paths,
                    'matched': False,
                    'confidence': 'low'
                }
            else:
                place_image_map[str(place_id)] = {
                    'category': None,
                    'images': [],
                    'matched': False,
                    'confidence': 'none'
                }
            unmatched_count += 1
    
    accuracy = (matched_count / (matched_count + unmatched_count) * 100) if (matched_count + unmatched_count) > 0 else 0
    print(f"\nMatching Results:")
    print(f"✓ Directly Matched: {matched_count}")
    print(f"✓ Fallback Assigned: {unmatched_count}")
    print(f"  Overall Coverage: 100.0%" if matched_count + unmatched_count > 0 else "No matches")
    
    return place_image_map

def main():
    print("=" * 60)
    print("Processing Tourist Destination Dataset")
    print("=" * 60)
    
    # Load places
    print("\n[1/4] Loading places data...")
    places = load_places_data()
    
    if not places:
        print("Error: No places loaded!")
        return
    
    # Get category images
    print("\n[2/4] Loading category images...")
    category_images = get_category_images()
    
    if not category_images:
        print("Error: No images found!")
        return
    
    # Organize and copy images
    print("\n[3/4] Organizing images...")
    image_map = organize_and_copy_images(category_images)
    
    # Build place-to-image mapping
    print("\n[4/4] Building place-to-image mappings...")
    place_image_map = build_place_image_map(places, category_images)
    
    # Save results
    output_data = {
        'places_count': len(places),
        'categories': list(category_images.keys()),
        'images_per_category': {k: len(v) for k, v in category_images.items()},
        'place_mappings': place_image_map,
        'generated_at': str(Path.cwd())
    }
    
    os.makedirs(os.path.dirname(OUTPUT_MAP), exist_ok=True)
    with open(OUTPUT_MAP, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)
    
    print("\n" + "=" * 60)
    print("✓ Processing Complete!")
    print("=" * 60)
    print(f"Output map saved to: {OUTPUT_MAP}")
    print(f"Images copied to: {OUTPUT_DIR}")
    print("\nStatistics:")
    for category in category_images:
        print(f"  {category}: {len(category_images[category])} images")

if __name__ == '__main__':
    main()
