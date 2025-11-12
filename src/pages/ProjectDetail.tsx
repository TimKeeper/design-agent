import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import InfiniteCanvas from '../components/Canvas/InfiniteCanvas';
import AIAgentPanel from '../components/AIAgent/AIAgentPanel';
import FloatingToolbar from '../components/Toolbar/FloatingToolbar';
import ContextMenu, { ContextMenuItem } from '../components/ContextMenu/ContextMenu';
import { useCanvasStore } from '../store/canvasStore';
import { useProjectStore } from '../store/projectStore';
import { Component } from '../types/canvas';
import '../App.css';

function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { currentProject, fetchProject } = useProjectStore();
  const { loadFromServer, saveToServer, initializeDefaultData, deleteComponent, editState, copyComponent, pasteComponent, clearCanvas, getCopiedComponent, setProjectId } = useCanvasStore();
  const hasInitialized = useRef(false);
  const [isAIAgentOpen, setIsAIAgentOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null);

  // 加载项目信息
  useEffect(() => {
    if (projectId) {
      setProjectId(projectId);
      fetchProject(projectId);
    }
  }, [projectId, fetchProject, setProjectId]);

  // 禁用默认右键菜单
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  // 从服务端加载数据，如果没有或为空则初始化默认数据
  useEffect(() => {
    if (hasInitialized.current || !projectId) return;
    hasInitialized.current = true;

    const loadData = async () => {
      try {
        await loadFromServer();
        const { components } = useCanvasStore.getState();
        // 如果加载的数据中没有组件，则初始化默认数据
        if (!components || components.length === 0) {
          initializeDefaultData();
        }
      } catch (error) {
        console.error('Failed to load from server, initializing default:', error);
        // 加载失败，初始化默认数据
        initializeDefaultData();
      }
    };

    loadData();
  }, [projectId, loadFromServer, initializeDefaultData]);

  // 自动保存（防抖处理）
  useEffect(() => {
    let saveTimeout: ReturnType<typeof setTimeout>;
    let lastComponents: Component[] = [];
    let lastCanvasZoom = 1;
    let lastCanvasPan = { x: 0, y: 0 };

    const debouncedSave = () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        saveToServer().catch(error => {
          console.error('Auto-save failed:', error);
        });
      }, 2000); // 2秒防抖
    };

    // 监听状态变化进行自动保存
    const unsubscribe = useCanvasStore.subscribe((state) => {
      // 检查组件是否变化
      const componentsChanged =
        state.components.length !== lastComponents.length ||
        JSON.stringify(state.components) !== JSON.stringify(lastComponents);

      // 检查画布状态是否变化
      const canvasChanged =
        state.canvasZoom !== lastCanvasZoom ||
        state.canvasPan.x !== lastCanvasPan.x ||
        state.canvasPan.y !== lastCanvasPan.y;

      if (componentsChanged || canvasChanged) {
        lastComponents = state.components;
        lastCanvasZoom = state.canvasZoom;
        lastCanvasPan = state.canvasPan;
        debouncedSave();
      }
    });

    const handleBeforeUnload = () => {
      clearTimeout(saveTimeout);
      // 同步保存（页面关闭时）
      saveToServer().catch(() => {
        // 忽略错误，因为页面正在关闭
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // 定期自动保存（每30秒）
    const autoSaveInterval = setInterval(() => {
      saveToServer().catch(error => {
        console.error('Periodic save failed:', error);
      });
    }, 30000);

    return () => {
      clearTimeout(saveTimeout);
      unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(autoSaveInterval);
    };
  }, [saveToServer]);

  // 键盘事件处理（快捷键）
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 如果正在编辑文本框，只处理 ESC 键
      if (editState.mode === 'editing') {
        if (e.key === 'Escape') {
          // ESC 退出编辑模式
          const activeElement = document.activeElement;
          if (activeElement && activeElement instanceof HTMLElement) {
            if (activeElement.contentEditable === 'true' ||
                activeElement.contentEditable === '' ||
                activeElement.tagName === 'INPUT' ||
                activeElement.tagName === 'TEXTAREA') {
              activeElement.blur();
            }
          }
          useCanvasStore.getState().setEditMode('idle');
        }
        return;
      }

      // 检查是否按下了 Ctrl/Cmd 键
      const isModifierPressed = e.ctrlKey || e.metaKey;

      // Ctrl/Cmd + C: 复制选中的组件
      if (isModifierPressed && e.key === 'c' && editState.selectedComponentId) {
        e.preventDefault();
        copyComponent(editState.selectedComponentId);
        return;
      }

      // Ctrl/Cmd + V: 粘贴组件到画布中心
      if (isModifierPressed && e.key === 'v') {
        e.preventDefault();
        const hasCopiedComponent = getCopiedComponent() !== null;
        if (hasCopiedComponent) {
          // 粘贴到画布中心（考虑当前缩放和平移）
          const { canvasZoom, canvasPan } = useCanvasStore.getState();
          const centerX = (-canvasPan.x / canvasZoom) + (window.innerWidth / 2 / canvasZoom);
          const centerY = (-canvasPan.y / canvasZoom) + (window.innerHeight / 2 / canvasZoom);
          pasteComponent({ x: centerX, y: centerY });
        }
        return;
      }

      // Ctrl/Cmd + Shift + D: 清空画布
      if (isModifierPressed && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        if (window.confirm('确定要清空画布吗？此操作不可撤销。')) {
          clearCanvas();
        }
        return;
      }

      // 缩放快捷键在 InfiniteCanvas 中处理

      // Delete 或 Backspace 删除选中的组件
      if ((e.key === 'Delete' || e.key === 'Backspace') && editState.selectedComponentId) {
        e.preventDefault();
        deleteComponent(editState.selectedComponentId);
        // 清除选中状态
        useCanvasStore.getState().setSelectedComponent(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [deleteComponent, editState, copyComponent, pasteComponent, clearCanvas, getCopiedComponent]);

  const handleBackToList = () => {
    navigate('/');
  };

  return (
    <div className="app">
      <div className="app-header">
        <button onClick={handleBackToList} className="back-button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
        <h1 className="app-title">{currentProject?.title || 'Loading...'}</h1>
      </div>
      <div className="app-body">
        <div className="canvas-container">
          <InfiniteCanvas onShowContextMenu={setContextMenu} />
        </div>
        <FloatingToolbar onToggleAIAgent={() => setIsAIAgentOpen(!isAIAgentOpen)} />
        <AIAgentPanel isOpen={isAIAgentOpen} onClose={() => setIsAIAgentOpen(false)} />
        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            items={contextMenu.items}
            onClose={() => setContextMenu(null)}
          />
        )}
      </div>
    </div>
  );
}

export default ProjectDetail;
