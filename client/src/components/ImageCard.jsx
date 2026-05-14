import { useRef } from 'react';
import { useLazyImage } from '../hooks/useDataset';
import '../styles/ImageCard.css';

/**
 * ImageCard component for displaying individual images with lazy loading
 */
function ImageCard({ image, onImageLoad, onImageError }) {
    const imgRef = useRef(null);
    const { isVisible, hasError, setHasError } = useLazyImage(imgRef);

    const handleImageLoad = () => {
        if (onImageLoad) onImageLoad(image.id);
    };

    const handleImageError = () => {
        console.error(`Failed to load image: ${image.url}`);
        setHasError(true);
        if (onImageError) onImageError(image.id);
    };

    return (
        <div className="image-card" ref={imgRef}>
            <div className="image-container">
                {isVisible ? (
                    <>
                        <img
                            src={image.url}
                            alt={image.description}
                            className={`image-asset ${hasError ? 'error' : ''}`}
                            onLoad={handleImageLoad}
                            onError={handleImageError}
                            loading="lazy"
                        />
                        {hasError && (
                            <div className="image-error">
                                <div className="error-icon">⚠️</div>
                                <p>Failed to load image</p>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="image-placeholder">
                        <div className="skeleton-loading" />
                    </div>
                )}
            </div>

            <div className="image-info">
                <span className="category-badge">{image.category}</span>
                <h3 className="image-name">{image.name}</h3>
                <p className="image-filename">{image.filename}</p>
            </div>
        </div>
    );
}

export default ImageCard;
