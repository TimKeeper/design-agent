import React, { useRef, useEffect, useState } from 'react';
import { TransformWrapper, TransformComponent, ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import { useTranslation } from 'react-i18next';
import { useCanvasStore } from '../../store/canvasStore';
import CanvasComponent from '../CanvasComponent/CanvasComponent';
import { ContextMenuItem } from '../ContextMenu/ContextMenu';

interface InfiniteCanvasProps {
  children?: React.ReactNode;
  onShowContextMenu?: (menu: { x: number; y: number; items: ContextMenuItem[] }) => void;
}

const InfiniteCanvas: React.FC<InfiniteCanvasProps> = ({ onShowContextMenu }) => {
  const { t } = useTranslation();
  const { components, canvasZoom, canvasPan, setCanvasZoom, setCanvasPan, isDraggingComponent, editState, setEditMode, setSelectedComponent, pasteComponent, clearCanvas, getCopiedComponent, undo, redo, canUndo, canRedo, pendingTextComponent, createTextComponent } = useCanvasStore();
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null);
  const zoomControlsRef = useRef<{ zoomIn: (step?: number) => void; zoomOut: (step?: number) => void; resetTransform: () => void } | null>(null);
  
  // 缩放步长配置
  const ZOOM_STEP = 0.1;
  
  // 缩放范围配置（与 TransformWrapper 保持一致）
  const MIN_SCALE = 0.05;
  const MAX_SCALE = 10;
  
  // 缩放输入值状态
  const [zoomInputValue, setZoomInputValue] = useState<string>(Math.round(canvasZoom * 100).toString());
  const [isEditingZoom, setIsEditingZoom] = useState(false);

  // 同步画布状态（仅在初始化时执行一次）
  useEffect(() => {
    if (transformRef.current) {
      transformRef.current.setTransform(
        canvasPan.x,
        canvasPan.y,
        canvasZoom,
        0
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  // 同步缩放输入值（当不在编辑状态时）
  useEffect(() => {
    if (!isEditingZoom) {
      setZoomInputValue(Math.round(canvasZoom * 100).toString());
    }
  }, [canvasZoom, isEditingZoom]);
  
  // 处理缩放输入变化
  const handleZoomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // 允许空值、数字和百分号
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setZoomInputValue(value);
    }
  };
  
  // 应用缩放输入值
  const applyZoomInput = () => {
    if (!zoomInputValue.trim()) {
      // 如果输入为空，恢复当前值
      setZoomInputValue(Math.round(canvasZoom * 100).toString());
      setIsEditingZoom(false);
      return;
    }
    
    const inputPercent = parseFloat(zoomInputValue);
    if (isNaN(inputPercent)) {
      // 如果输入无效，恢复当前值
      setZoomInputValue(Math.round(canvasZoom * 100).toString());
      setIsEditingZoom(false);
      return;
    }
    
    // 转换为缩放值（0.05 = 5%, 1 = 100%, 10 = 1000%）
    const targetScale = inputPercent / 100;
    
    // 限制在范围内
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, targetScale));
    
    // 应用缩放
    if (transformRef.current) {
      transformRef.current.setTransform(
        canvasPan.x,
        canvasPan.y,
        clampedScale,
        300 // 动画时长（毫秒）
      );
    }
    
    // 更新输入值显示
    setZoomInputValue(Math.round(clampedScale * 100).toString());
    setIsEditingZoom(false);
  };
  
  // 处理缩放输入回车
  const handleZoomInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyZoomInput();
    } else if (e.key === 'Escape') {
      // 取消编辑，恢复当前值
      setZoomInputValue(Math.round(canvasZoom * 100).toString());
      setIsEditingZoom(false);
      e.currentTarget.blur();
    }
  };

  // 键盘快捷键处理（缩放相关）
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 如果正在编辑文本框，不处理缩放
      if (editState.mode === 'editing') {
        return;
      }

      const isModifierPressed = e.ctrlKey || e.metaKey;

      // Ctrl/Cmd + Plus/Equal: 放大
      if (isModifierPressed && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        zoomControlsRef.current?.zoomIn(ZOOM_STEP);
        return;
      }

      // Ctrl/Cmd + Minus: 缩小
      if (isModifierPressed && e.key === '-') {
        e.preventDefault();
        zoomControlsRef.current?.zoomOut(ZOOM_STEP);
        return;
      }

      // Ctrl/Cmd + 0: 重置视图
      if (isModifierPressed && e.key === '0') {
        e.preventDefault();
        zoomControlsRef.current?.resetTransform();
        return;
      }

      // Ctrl/Cmd + Z: 撤销
      if (isModifierPressed && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) {
          undo();
        }
        return;
      }

      // Ctrl/Cmd + Shift + Z 或 Ctrl/Cmd + Y: 重做
      if (isModifierPressed && ((e.shiftKey && e.key === 'Z') || e.key === 'y')) {
        e.preventDefault();
        if (canRedo) {
          redo();
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editState, canUndo, canRedo, undo, redo]);

  return (
    <div className="w-full h-full bg-gray-100 overflow-hidden">
      <TransformWrapper
        ref={transformRef}
        initialScale={canvasZoom}
        initialPositionX={canvasPan.x}
        initialPositionY={canvasPan.y}
        minScale={MIN_SCALE}
        maxScale={MAX_SCALE}
        limitToBounds={false}
        centerOnInit={true}
        wheel={{
          step: 0.1,
        }}
        panning={{
          disabled: isDraggingComponent, // 当拖拽组件时禁用画布拖拽
          velocityDisabled: false,
          lockAxisX: false,
          lockAxisY: false,
        }}
        doubleClick={{
          disabled: true,
        }}
        onTransformed={(ref) => {
          const state = ref.state;
          setCanvasZoom(state.scale);
          setCanvasPan({ x: state.positionX, y: state.positionY });
        }}
      >
        {({ zoomIn, zoomOut, resetTransform }) => {
          // 保存缩放控制函数供键盘快捷键使用
          zoomControlsRef.current = { zoomIn, zoomOut, resetTransform };
          
          return (
          <>
            {/* 缩放控制和撤销/重做 */}
            <div className="absolute bottom-4 left-4 z-50 flex items-center gap-2 bg-white rounded-lg shadow-lg p-2">
              {/* 撤销按钮 */}
              <button
                onClick={() => undo()}
                disabled={!canUndo}
                className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                title={`${t('canvas.undo')} (Ctrl+Z)`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 6h6a4 4 0 0 1 4 4v0a4 4 0 0 1-4 4H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M6 4L4 6l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {/* 重做按钮 */}
              <button
                onClick={() => redo()}
                disabled={!canRedo}
                className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                title={`${t('canvas.redo')} (Ctrl+Shift+Z)`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 6H6a4 4 0 0 0-4 4v0a4 4 0 0 0 4 4h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10 4l2 2-2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <div className="w-px h-6 bg-gray-300 mx-1" />
              <button
                onClick={() => zoomOut(ZOOM_STEP)}
                className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium"
              >
                -
              </button>
              <input
                type="text"
                value={zoomInputValue}
                onChange={handleZoomInputChange}
                onKeyDown={handleZoomInputKeyDown}
                onFocus={() => setIsEditingZoom(true)}
                onBlur={applyZoomInput}
                className="px-3 py-1 text-sm font-medium min-w-[60px] text-center border border-transparent rounded focus:border-blue-500 focus:outline-none bg-transparent"
                style={{ width: '60px' }}
                placeholder={`${Math.round(MIN_SCALE * 100)}-${Math.round(MAX_SCALE * 100)}`}
              />
              <span className="text-sm font-medium">%</span>
              <button
                onClick={() => zoomIn(ZOOM_STEP)}
                className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium"
              >
                +
              </button>
              <button
                onClick={() => resetTransform()}
                className="px-3 py-1 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium ml-2"
              >
                {t('canvas.reset')}
              </button>
            </div>

            <TransformComponent
              wrapperClass="w-full h-full"
              contentClass="react-transform-component w-full h-full"
            >
              <div 
                className="relative w-full h-full" 
                style={{ minWidth: '2000px', minHeight: '2000px' }}
                onMouseDown={(e) => {
                  // 点击画布空白区域，让所有编辑元素失去焦点并取消选中
                  if (e.target === e.currentTarget) {
                    // 如果处于等待创建文本组件状态，在点击位置创建文本组件
                    if (pendingTextComponent) {
                      e.preventDefault();
                      e.stopPropagation();
                      
                      // 计算画布坐标
                      const container = e.currentTarget as HTMLElement;
                      const containerRect = container.getBoundingClientRect();
                      const relativeX = e.clientX - containerRect.left;
                      const relativeY = e.clientY - containerRect.top;
                      
                      // 转换为画布坐标（考虑缩放和平移）
                      // 使用与右键菜单相同的坐标转换公式
                      const canvasX = (relativeX / canvasZoom) - (canvasPan.x / canvasZoom);
                      const canvasY = (relativeY / canvasZoom) - (canvasPan.y / canvasZoom);
                      
                      createTextComponent({ x: canvasX, y: canvasY });
                      return;
                    }
                    
                    // 取消选中
                    setSelectedComponent(null);
                    
                    // 让当前聚焦的元素失去焦点
                    if (document.activeElement && document.activeElement instanceof HTMLElement) {
                      // 如果是可编辑元素，让其失去焦点
                      if (document.activeElement.contentEditable === 'true' || 
                          document.activeElement.contentEditable === '' ||
                          document.activeElement.tagName === 'INPUT' ||
                          document.activeElement.tagName === 'TEXTAREA') {
                        document.activeElement.blur();
                      }
                    }
                    // 同时取消编辑状态
                    if (editState.mode === 'editing') {
                      setEditMode('idle');
                    }
                  }
                }}
                onContextMenu={(e) => {
                  // 空白区域右键菜单
                  if (e.target === e.currentTarget && onShowContextMenu) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const { canvasZoom, canvasPan } = useCanvasStore.getState();
                    // 计算画布坐标（考虑容器的位置）
                    const container = e.currentTarget as HTMLElement;
                    const containerRect = container.getBoundingClientRect();
                    const relativeX = e.clientX - containerRect.left;
                    const relativeY = e.clientY - containerRect.top;
                    // 转换为画布坐标（考虑缩放和平移）
                    const canvasX = (relativeX / canvasZoom) - (canvasPan.x / canvasZoom);
                    const canvasY = (relativeY / canvasZoom) - (canvasPan.y / canvasZoom);
                    
                    const hasCopiedComponent = getCopiedComponent() !== null;
                    
                    const items: ContextMenuItem[] = [
                      {
                        label: t('canvas.paste'),
                        action: () => {
                          pasteComponent({ x: canvasX, y: canvasY });
                        },
                        disabled: !hasCopiedComponent,
                      },
                      { divider: true },
                      {
                        label: t('canvas.clearCanvas'),
                        action: () => {
                          if (window.confirm(t('canvas.clearCanvasConfirm'))) {
                            clearCanvas();
                          }
                        },
                      },
                      { divider: true },
                      {
                        label: t('canvas.zoomIn'),
                        action: () => {
                          zoomIn(ZOOM_STEP);
                        },
                      },
                      {
                        label: t('canvas.zoomOut'),
                        action: () => {
                          zoomOut(ZOOM_STEP);
                        },
                      },
                      {
                        label: t('canvas.resetView'),
                        action: () => {
                          resetTransform();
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
                {components.map((component) => (
                  <CanvasComponent 
                    key={component.id} 
                    component={component} 
                    onShowContextMenu={onShowContextMenu}
                  />
                ))}
              </div>
            </TransformComponent>
          </>
          );
        }}
      </TransformWrapper>
    </div>
  );
};

export default InfiniteCanvas;

