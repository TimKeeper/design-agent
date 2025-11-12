import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useCanvasStore } from '../../store/canvasStore';
import { mockUploadImage, mockUploadVideo } from '../../services/mockApi';
import { Component, ImageContent, MarkdownContent, VideoContent, TextContent } from '../../types/canvas';
import './FloatingToolbar.css';

interface FloatingToolbarProps {
  onToggleAIAgent: () => void;
}

const FloatingToolbar: React.FC<FloatingToolbarProps> = ({ onToggleAIAgent }) => {
  const { t } = useTranslation();
  const { addComponent, setPendingTextComponent } = useCanvasStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  // 创建组件
  const createComponent = (type: string, content?: ImageContent | MarkdownContent | VideoContent | TextContent) => {
    const defaultContent = getDefaultContent(type);
    const finalContent = content || defaultContent;
    const component: Component = {
      id: `comp-${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: type as 'CreativeBrief' | 'StoryBoard' | 'Markdown' | 'Image' | 'Video' | 'Text',
      position: {
        x: Math.random() * 400 + 200,
        y: Math.random() * 400 + 200,
      },
      size: getDefaultSize(type),
      content: finalContent as Component['content'],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiGenerated: false,
      },
    };
    addComponent(component);
    
    if (type === 'Markdown' || type === 'Text') {
      setTimeout(() => {
        const { setEditMode, setSelectedComponent } = useCanvasStore.getState();
        setSelectedComponent(component.id);
        setEditMode('editing', component.id);
      }, 100);
    }
  };

  // 处理图片选择
  const handleImageButtonClick = () => {
    fileInputRef.current?.click();
  };

  // 处理视频选择
  const handleVideoButtonClick = () => {
    videoInputRef.current?.click();
  };

  // 处理图片文件选择
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      alert(t('toolbar.selectImage'));
      e.target.value = ''; // 清空输入
      return;
    }

    // 验证文件大小（例如：最大 10MB）
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      alert(t('toolbar.imageTooLarge'));
      e.target.value = '';
      return;
    }

    setIsUploading(true);

    try {
      // 上传图片到服务端
      const imageUrl = await mockUploadImage(file);

      // 创建图片组件
      createComponent('Image', {
        src: imageUrl,
        alt: file.name,
        fit: 'cover',
      });
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert(t('toolbar.uploadFailed'));
    } finally {
      setIsUploading(false);
      e.target.value = ''; // 清空输入，允许重复选择同一文件
    }
  };

  // 处理视频文件选择
  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('video/')) {
      alert(t('toolbar.selectVideo'));
      e.target.value = ''; // 清空输入
      return;
    }

    // 验证文件大小（例如：最大 100MB）
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      alert(t('toolbar.videoTooLarge'));
      e.target.value = '';
      return;
    }

    setIsUploadingVideo(true);

    try {
      // 上传视频到服务端
      const videoUrl = await mockUploadVideo(file);

      // 创建视频组件
      createComponent('Video', {
        src: videoUrl,
        alt: file.name,
        fit: 'cover',
        poster: '',
        autoplay: false,
        loop: false,
        muted: false,
        controls: true,
      });
    } catch (error) {
      console.error('Failed to upload video:', error);
      alert(t('toolbar.uploadFailed'));
    } finally {
      setIsUploadingVideo(false);
      e.target.value = ''; // 清空输入，允许重复选择同一文件
    }
  };

  const getDefaultSize = (type: string) => {
    switch (type) {
      case 'Markdown':
        return { width: 500, height: 400 };
      case 'Image':
        return { width: 400, height: 300 };
      case 'Video':
        return { width: 640, height: 360 };
      case 'Text':
        return { width: 300, height: 150 };
      default:
        return { width: 300, height: 200 };
    }
  };

  const getDefaultContent = (type: string) => {
    switch (type) {
      case 'Markdown':
        return {
          markdown: '',
        };
      case 'Image':
        return {
          src: 'https://via.placeholder.com/400x300',
          alt: '图片',
          fit: 'cover',
        };
      case 'Video':
        return {
          src: '',
          poster: '',
          autoplay: false,
          loop: false,
          muted: false,
          controls: true,
        };
      case 'Text':
        return {
          text: '',
        };
      default:
        return {};
    }
  };

  return (
    <div className="floating-toolbar">
      <div className="toolbar-tools">
        <button
          className="toolbar-icon-button"
          onClick={() => setPendingTextComponent(true)}
          title={t('toolbar.text')}
        >
          <svg className="toolbar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 20h16M4 4h8M4 12h12" strokeLinecap="round"/>
          </svg>
        </button>
        {/* <button
          className="toolbar-icon-button"
          onClick={() => createComponent('Markdown')}
          title={t('toolbar.markdown')}
        >
          <svg className="toolbar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h12" strokeLinecap="round"/>
          </svg>
        </button> */}
        <button
          className="toolbar-icon-button"
          onClick={handleImageButtonClick}
          disabled={isUploading}
          title={isUploading ? t('toolbar.uploading') : t('toolbar.image')}
        >
          {isUploading ? (
            <div className="loading-spinner-small"></div>
          ) : (
            <svg className="toolbar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path d="M21 15l-5-5L5 21"/>
            </svg>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageFileChange}
          style={{ display: 'none' }}
        />
        <button
          className="toolbar-icon-button"
          onClick={handleVideoButtonClick}
          disabled={isUploadingVideo}
          title={isUploadingVideo ? t('toolbar.uploading') : t('toolbar.video')}
        >
          {isUploadingVideo ? (
            <div className="loading-spinner-small"></div>
          ) : (
            <svg className="toolbar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="23 7 16 12 23 17 23 7"/>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
          )}
        </button>
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          onChange={handleVideoFileChange}
          style={{ display: 'none' }}
        />
      </div>
      <div className="toolbar-divider"></div>
      <button
        className="toolbar-ai-button"
        onClick={onToggleAIAgent}
        title={t('toolbar.aiAssistant')}
      >
        <svg
          className="ai-icon"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2L2 7L12 12L22 7L12 2Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M2 17L12 22L22 17"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M2 12L12 17L22 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </button>
    </div>
  );
};

export default FloatingToolbar;

