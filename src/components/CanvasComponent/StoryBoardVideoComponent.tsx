import React, { useState, useRef } from 'react';
import { Component } from '../../types/canvas';
import { StoryBoardVideoData } from '../../types/chat';
import './StoryBoardVideoComponent.css';

interface StoryBoardVideoComponentProps {
  component: Component;
}

const StoryBoardVideoComponent: React.FC<StoryBoardVideoComponentProps> = ({ component }) => {
  const content = component.content as { videoList: StoryBoardVideoData['videoList'] };
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const isLoading = component.metadata?.isLoading || false;

  // 计算组件内容区域的最小宽度
  // 公式：视频宽度(200px) * n + 间距(12px) * (n - 1)
  const videosCount = content.videoList.length;
  const minContentWidth = videosCount > 0
    ? 200 * videosCount + 12 * (videosCount - 1)
    : 0;

  // 处理视频点击播放
  const handleVideoClick = (index: number) => {
    const video = videoRefs.current[index];
    if (!video) return;

    if (playingIndex === index) {
      // 如果当前视频正在播放，暂停它
      video.pause();
      setPlayingIndex(null);
    } else {
      // 暂停其他所有视频
      videoRefs.current.forEach((v, i) => {
        if (v && i !== index && !v.paused) {
          v.pause();
        }
      });
      // 播放点击的视频
      video.play();
      setPlayingIndex(index);
    }
  };

  // 处理视频结束
  const handleVideoEnded = () => {
    setPlayingIndex(null);
  };

  if (content.videoList.length === 0) {
    return (
      <div className="storyboard-video-container">
        <div className="storyboard-video-header">
          <h3 className="storyboard-video-title">
            {component.metadata?.title || '分镜视频'}
          </h3>
        </div>
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M23 7l-7 5 7 5V7z" stroke="currentColor" strokeWidth="2"/>
            <rect x="1" y="5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
          </svg>
          <div>暂无视频数据</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`storyboard-video-container ${isLoading ? 'loading' : ''}`}>
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">正在生成分镜视频...</div>
        </div>
      )}

      {/* 头部 */}
      <div className="storyboard-video-header">
        <h3 className="storyboard-video-title">
          {component.metadata?.title || '分镜视频'}
        </h3>
      </div>

      {/* 主体 - 视频网格 */}
      <div className="storyboard-video-body">
        <div className="videos-grid" style={{ minWidth: `${minContentWidth}px` }}>
          {content.videoList.map((video, index) => (
            <div key={index} className="video-card">
              <div
                className="video-wrapper"
                onClick={() => handleVideoClick(index)}
              >
                <video
                  ref={(el) => (videoRefs.current[index] = el)}
                  src={video.src}
                  className="video-player"
                  style={{ objectFit: video.fit || 'cover' }}
                  onEnded={handleVideoEnded}
                  playsInline
                  preload="metadata"
                />

                {/* 播放按钮覆盖层 */}
                {playingIndex !== index && (
                  <div className="video-play-overlay">
                    <div className="play-button">
                      <svg viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" fill="white" fillOpacity="0.9"/>
                        <path d="M10 8l6 4-6 4V8z" fill="#3b82f6"/>
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {/* 视频描述 */}
              {video.alt && (
                <div className="video-description">
                  {video.alt}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StoryBoardVideoComponent;
