import React, { useState, useRef } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component } from '../../types/canvas';
import CreativeBriefComponent from './CreativeBriefComponent';
import StoryBoardComponent from './StoryBoardComponent';
import StoryBoardVideoComponent from './StoryBoardVideoComponent';
import MarkdownComponent from './MarkdownComponent';
import ImageComponent from './ImageComponent';
import VideoComponent from './VideoComponent';
import TextComponent from './TextComponent';
import { ContextMenuItem } from '../ContextMenu/ContextMenu';
import './CanvasComponent.css';

interface CanvasComponentProps {
  component: Component;
  onShowContextMenu?: (menu: { x: number; y: number; items: ContextMenuItem[] }) => void;
}

const CanvasComponent: React.FC<CanvasComponentProps> = ({ component, onShowContextMenu }) => {
  const { updateComponent, editState, setEditMode, setIsDraggingComponent, setSelectedComponent, copyComponent, deleteComponent } = useCanvasStore();
  const [isDragging, setIsDragging] = useState(false);
  const componentRef = useRef<HTMLDivElement>(null);
  const resizeHandleRef = useRef<HTMLDivElement>(null);

  const isEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;
  const isSelected = editState.selectedComponentId === component.id;

  // 处理组件点击（选中组件）
  const handleComponentClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    // 如果点击在关闭按钮或调整大小手柄上，不选中
    if (target.closest('.component-close') || target.closest('.resize-handle')) {
      return;
    }
    
    // 选中当前组件
    setSelectedComponent(component.id);
  };

  // 拖拽处理
  const handleMouseDown = (e: React.MouseEvent) => {
    // 如果处于等待创建文本组件状态，点击组件时取消等待状态
    const { pendingTextComponent, setPendingTextComponent } = useCanvasStore.getState();
    if (pendingTextComponent) {
      setPendingTextComponent(false);
    }
    // 如果正在编辑，不启动拖拽
    if (isEditing) {
      e.stopPropagation();
      return;
    }

    const target = e.target as HTMLElement;
    const isEditableArea = target.closest('.editable-content') || 
                           target.closest('.markdown-preview') || 
                           target.closest('.markdown-placeholder') ||
                           target.closest('.text-display') ||
                           target.closest('.text-editor');
    
    if (isEditableArea) {
      // 点击可编辑区域时，选中组件但不启动拖拽
      setSelectedComponent(component.id);
      e.stopPropagation();
      return;
    }

    // 检查是否点击在关闭按钮上
    if (target.closest('.component-close')) {
      e.stopPropagation();
      return;
    }

    // 检查是否点击在调整大小手柄上
    if (target.closest('.resize-handle')) {
      e.stopPropagation();
      return;
    }

    // 选中组件
    setSelectedComponent(component.id);

    // 阻止事件冒泡，防止触发画布的拖拽
    e.stopPropagation();
    e.preventDefault();

    setIsDragging(true);
    setEditMode('dragging', component.id);
    setIsDraggingComponent(true); // 通知画布禁用拖拽

    // 记录初始鼠标位置（屏幕坐标）
    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startComponentX = component.position.x;
    const startComponentY = component.position.y;

    const handleMouseMove = (e: MouseEvent) => {
      // 计算鼠标移动的偏移（屏幕坐标）
      const deltaX = e.clientX - startMouseX;
      const deltaY = e.clientY - startMouseY;

      // 获取当前缩放级别
      const { canvasZoom } = useCanvasStore.getState();
      
      // 将屏幕坐标的偏移转换为画布坐标的偏移
      const deltaCanvasX = deltaX / canvasZoom;
      const deltaCanvasY = deltaY / canvasZoom;

      // 计算新位置
      const newX = startComponentX + deltaCanvasX;
      const newY = startComponentY + deltaCanvasY;

      updateComponent(component.id, {
        position: {
          x: newX,
          y: newY,
        },
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setEditMode('idle');
      setIsDraggingComponent(false); // 恢复画布拖拽
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // 调整大小处理
  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditMode('resizing', component.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = component.size.width;
    const startHeight = component.size.height;
    const { canvasZoom } = useCanvasStore.getState();

    const handleMouseMove = (e: MouseEvent) => {
      // 考虑缩放级别
      const deltaX = (e.clientX - startX) / canvasZoom;
      const deltaY = (e.clientY - startY) / canvasZoom;
      
      updateComponent(component.id, {
        size: {
          width: Math.max(200, startWidth + deltaX),
          height: Math.max(150, startHeight + deltaY),
        },
      });
    };

    const handleMouseUp = () => {
      setEditMode('idle');
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // 渲染组件内容
  const renderComponentContent = () => {
    switch (component.type) {
      case 'CreativeBrief':
        return <CreativeBriefComponent component={component} />;
      case 'StoryBoard':
        return <StoryBoardComponent component={component} />;
      case 'StoryBoardVideo':
        return <StoryBoardVideoComponent component={component} />;
      case 'Markdown':
        return <MarkdownComponent component={component} />;
      case 'Image':
        return <ImageComponent component={component} />;
      case 'Video':
        return <VideoComponent component={component} />;
      case 'Text':
        return <TextComponent component={component} />;
      default:
        return null;
    }
  };

  return (
    <div
      ref={componentRef}
      className={`canvas-component ${component.type.toLowerCase()} ${isEditing ? 'editing' : ''} ${isDragging ? 'dragging' : ''} ${isSelected ? 'selected' : ''}`}
      style={{
        position: 'absolute',
        left: component.position.x,
        top: component.position.y,
        width: component.size.width,
      }}
      onMouseDown={handleMouseDown}
      onClick={handleComponentClick}
      onContextMenu={(e) => {
        // 组件右键菜单（包括可编辑区域）
        e.preventDefault();
        e.stopPropagation();
        
        // 选中组件
        setSelectedComponent(component.id);
        
        if (onShowContextMenu) {
          const items: ContextMenuItem[] = [
            {
              label: '复制',
              action: () => {
                copyComponent(component.id);
              },
            },
            {
              label: '删除',
              action: () => {
                deleteComponent(component.id);
                setSelectedComponent(null);
              },
            },
          ];
          
          onShowContextMenu({
            x: e.clientX,
            y: e.clientY,
            items,
          });
        }
      }}
    >
      {/* 组件标题栏 */}
      {/* <div className="component-header">
        <span className="component-title">
          {component.type === 'CreativeBrief' ? '创意简报' : 
           component.type === 'StoryBoard' ? '分镜脚本' : 
           component.type === 'Markdown' ? 'Markdown' : '组件'}
          {component.metadata?.aiGenerated && (
            <span className="ai-badge">AI</span>
          )}
        </span>
        <button
          className="component-close"
          onClick={(e) => {
            e.stopPropagation();
            useCanvasStore.getState().deleteComponent(component.id);
          }}
        >
          ×
        </button>
      </div> */}

      {/* 组件内容 */}
      <div className="component-content">
        {renderComponentContent()}
      </div>

      {/* 调整大小手柄 */}
      {!isEditing && component.type !== 'CreativeBrief' && component.type !== 'StoryBoard' && component.type !== 'StoryBoardVideo' && (
        <div
          ref={resizeHandleRef}
          className="resize-handle"
          onMouseDown={handleResizeStart}
        />
      )}
    </div>
  );
};

export default CanvasComponent;

