import React, { useState, useEffect } from 'react';
import { Component, ImageContent } from '../../types/canvas';
import './ImageComponent.css';

interface ImageComponentProps {
  component: Component;
}

const ImageComponent: React.FC<ImageComponentProps> = ({ component }) => {
  const content = component.content as ImageContent;
  const [imageSrc, setImageSrc] = useState(content.src || '');
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const externalSrc = content.src || '';
    if (externalSrc !== imageSrc) {
      setImageSrc(externalSrc);
      setImageError(false);
    }
  }, [content.src, imageSrc]);

  // 处理图片加载错误
  const handleImageError = () => {
    setImageError(true);
  };

  // 处理图片加载成功
  const handleImageLoad = () => {
    setImageError(false);
    setIsLoading(false);
  };

  // 处理图片开始加载
  const handleImageLoadStart = () => {
    setIsLoading(true);
    setImageError(false);
  };

  const fit = content.fit || 'cover';

  return (
    <div className="image-component">
      {isLoading && !imageError && (
        <div className="image-loading">
          <div className="loading-spinner"></div>
          <span>加载中...</span>
        </div>
      )}
      {imageError ? (
        <div className="image-error">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <path d="M21 15l-5-5L5 21"/>
          </svg>
          <p>图片加载失败</p>
          <p className="image-error-url">{imageSrc}</p>
        </div>
      ) : (
        <img
          src={imageSrc}
          alt={content.alt || '图片'}
          className={`image-content image-fit-${fit}`}
          onError={handleImageError}
          onLoad={handleImageLoad}
          onLoadStart={handleImageLoadStart}
          style={{
            objectFit: fit,
          }}
        />
      )}
    </div>
  );
};

export default ImageComponent;

