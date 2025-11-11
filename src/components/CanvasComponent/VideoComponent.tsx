import React, { useState, useEffect, useRef } from 'react';
import { Component, VideoContent } from '../../types/canvas';
import './VideoComponent.css';

interface VideoComponentProps {
  component: Component;
}

const VideoComponent: React.FC<VideoComponentProps> = ({ component }) => {
  const content = component.content as VideoContent;
  const [videoSrc, setVideoSrc] = useState(content.src || '');
  const [videoError, setVideoError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const externalSrc = content.src || '';
    if (externalSrc !== videoSrc) {
      setVideoSrc(externalSrc);
      setVideoError(false);
    }
  }, [content.src, videoSrc]);

  useEffect(() => {
    if (videoRef.current && videoSrc) {
      videoRef.current.load();
    }
  }, [videoSrc, content.autoplay, content.loop, content.muted, content.controls]);

  // 处理视频加载错误
  const handleVideoError = () => {
    setVideoError(true);
    setIsLoading(false);
  };

  // 处理视频加载成功
  const handleVideoLoadedData = () => {
    setVideoError(false);
    setIsLoading(false);
  };

  // 处理视频开始加载
  const handleVideoLoadStart = () => {
    setIsLoading(true);
    setVideoError(false);
  };

  const fit = content.fit || 'cover';
  const poster = content.poster || '';
  const autoplay = content.autoplay !== undefined ? content.autoplay : false;
  const loop = content.loop !== undefined ? content.loop : false;
  const muted = content.muted !== undefined ? content.muted : false;
  const controls = content.controls !== undefined ? content.controls : true;

  return (
    <div className="video-component">
      {isLoading && !videoError && videoSrc && (
        <div className="video-loading">
          <div className="loading-spinner"></div>
          <span>加载中...</span>
        </div>
      )}
      {videoError && videoSrc ? (
        <div className="video-error">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"/>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
          </svg>
          <p>视频加载失败</p>
          <p className="video-error-url">{videoSrc}</p>
        </div>
      ) : videoSrc ? (
        <video
          ref={videoRef}
          src={videoSrc}
          poster={poster}
          className={`video-content video-fit-${fit}`}
          onError={handleVideoError}
          onLoadedData={handleVideoLoadedData}
          onLoadStart={handleVideoLoadStart}
          autoPlay={autoplay}
          loop={loop}
          muted={muted}
          controls={controls}
          playsInline
          style={{
            objectFit: fit,
          }}
        />
      ) : (
        <div className="video-empty">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="23 7 16 12 23 17 23 7"/>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
          </svg>
          <p>暂无视频</p>
        </div>
      )}
    </div>
  );
};

export default VideoComponent;

