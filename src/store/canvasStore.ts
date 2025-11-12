import { create } from 'zustand';
import { Component, CanvasData, EditState, Position, Size, ComponentType, BaseComponentContent, CreativeBriefContent, StoryBoardContent, StoryBoardVideoContent, MarkdownContent, TextContent, ImageContent, VideoContent } from '../types/canvas';
import * as api from '../services/api';

interface HistoryState {
  components: Component[];
  canvasZoom: number;
  canvasPan: Position;
}

interface CanvasStore {
  // 数据
  components: Component[];
  canvasZoom: number;
  canvasPan: Position;
  editState: EditState;
  isDraggingComponent: boolean;
  copiedComponent: Component | null;
  pendingTextComponent: boolean;
  setIsDraggingComponent: (isDragging: boolean) => void;
  setPendingTextComponent: (pending: boolean) => void;
  
  // 撤销/重做
  history: HistoryState[];
  historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  saveHistory: () => void;
  
  // 操作
  addComponent: (component: Component) => void;
  createTextComponent: (position: Position) => Component;
  updateComponent: (id: string, updates: Partial<Component>, skipHistory?: boolean) => void;
  deleteComponent: (id: string) => void;
  setCanvasZoom: (zoom: number) => void;
  setCanvasPan: (pan: Position) => void;
  setEditMode: (mode: EditState['mode'], componentId?: string | null) => void;
  setSelectedComponent: (componentId: string | null) => void;
  
  // AI Agent 操作
  addComponentFromAI: (type: ComponentType, content: BaseComponentContent, position?: Position, size?: Size, agentNodeId?: string) => string;
  addLoadingArtifactComponent: (artifactType: string, agentNodeId: string, title?: string, position?: Position) => string;
  updateArtifactComponent: (agentNodeId: string, content: BaseComponentContent) => void;
  locateComponentByAgentId: (agentNodeId: string) => void;
  
  // 复制/粘贴操作
  copyComponent: (id: string) => void;
  pasteComponent: (position?: Position) => void;
  clearCanvas: () => void;
  getCopiedComponent: () => Component | null;
  
  // 数据持久化
  getCanvasData: () => CanvasData;
  loadCanvasData: (data: CanvasData) => void;
  saveToServer: () => Promise<void>;
  loadFromServer: () => Promise<void>;
  initializeDefaultData: () => void;
  currentProjectId: string;
  setProjectId: (id: string) => void;
}

export const useCanvasStore = create<CanvasStore>((set, get) => {
  // 创建初始历史记录
  const createHistoryState = (): HistoryState => ({
    components: get().components,
    canvasZoom: get().canvasZoom,
    canvasPan: get().canvasPan,
  });

  return {
    // 初始状态
    components: [],
    canvasZoom: 1,
    canvasPan: { x: 0, y: 0 },
    editState: {
      mode: 'idle',
      editingComponentId: null,
      selectedComponentId: null,
    },
    isDraggingComponent: false,
    setIsDraggingComponent: (isDragging) => set({ isDraggingComponent: isDragging }),
    pendingTextComponent: false,
    setPendingTextComponent: (pending) => set({ pendingTextComponent: pending }),
    currentProjectId: 'default',
    setProjectId: (id) => set({ currentProjectId: id }),
    copiedComponent: null as Component | null,
    
    // 撤销/重做
    history: [] as HistoryState[],
    historyIndex: -1,
    canUndo: false,
    canRedo: false,
    
    // 保存历史记录
    saveHistory: () => {
      const state = get();
      const newHistoryState = createHistoryState();
      const newHistory = [...state.history.slice(0, state.historyIndex + 1), newHistoryState];
      // 限制历史记录最大长度为 50
      const maxHistory = 50;
      const trimmedHistory = newHistory.length > maxHistory 
        ? newHistory.slice(-maxHistory) 
        : newHistory;
      
      set({
        history: trimmedHistory,
        historyIndex: trimmedHistory.length - 1,
        canUndo: trimmedHistory.length > 1,
        canRedo: false,
      });
    },
    
    // 撤销
    undo: () => {
      const state = get();
      
      // 如果正在编辑，先退出编辑模式（模拟点击空白区域）
      if (state.editState.mode === 'editing') {
        // 让所有正在编辑的元素失去焦点
        const activeElement = document.activeElement;
        if (activeElement && activeElement instanceof HTMLElement) {
          if (activeElement.contentEditable === 'true' || 
              activeElement.contentEditable === '' ||
              activeElement.tagName === 'INPUT' ||
              activeElement.tagName === 'TEXTAREA') {
            activeElement.blur();
          }
        }
        // 退出编辑模式（这会保存历史记录）
        get().setEditMode('idle');
        // 取消选中组件
        get().setSelectedComponent(null);
        
        // 延迟执行撤销，确保编辑模式已完全退出
        setTimeout(() => {
          const newState = get();
          if (newState.historyIndex > 0) {
            const previousState = newState.history[newState.historyIndex - 1];
            set({
              components: previousState.components,
              canvasZoom: previousState.canvasZoom,
              canvasPan: previousState.canvasPan,
              historyIndex: newState.historyIndex - 1,
              canUndo: newState.historyIndex - 1 > 0,
              canRedo: true,
            });
          }
        }, 0);
        return;
      }
      
      // 正常撤销流程
      if (state.historyIndex > 0) {
        const previousState = state.history[state.historyIndex - 1];
        set({
          components: previousState.components,
          canvasZoom: previousState.canvasZoom,
          canvasPan: previousState.canvasPan,
          historyIndex: state.historyIndex - 1,
          canUndo: state.historyIndex - 1 > 0,
          canRedo: true,
        });
      }
    },
    
    // 重做
    redo: () => {
      const state = get();
      
      // 如果正在编辑，先退出编辑模式（模拟点击空白区域）
      if (state.editState.mode === 'editing') {
        // 让所有正在编辑的元素失去焦点
        const activeElement = document.activeElement;
        if (activeElement && activeElement instanceof HTMLElement) {
          if (activeElement.contentEditable === 'true' || 
              activeElement.contentEditable === '' ||
              activeElement.tagName === 'INPUT' ||
              activeElement.tagName === 'TEXTAREA') {
            activeElement.blur();
          }
        }
        // 退出编辑模式（这会保存历史记录）
        get().setEditMode('idle');
        // 取消选中组件
        get().setSelectedComponent(null);
        
        // 延迟执行重做，确保编辑模式已完全退出
        setTimeout(() => {
          const newState = get();
          if (newState.historyIndex < newState.history.length - 1) {
            const nextState = newState.history[newState.historyIndex + 1];
            set({
              components: nextState.components,
              canvasZoom: nextState.canvasZoom,
              canvasPan: nextState.canvasPan,
              historyIndex: newState.historyIndex + 1,
              canUndo: true,
              canRedo: newState.historyIndex + 1 < newState.history.length - 1,
            });
          }
        }, 0);
        return;
      }
      
      // 正常重做流程
      if (state.historyIndex < state.history.length - 1) {
        const nextState = state.history[state.historyIndex + 1];
        set({
          components: nextState.components,
          canvasZoom: nextState.canvasZoom,
          canvasPan: nextState.canvasPan,
          historyIndex: state.historyIndex + 1,
          canUndo: true,
          canRedo: state.historyIndex + 1 < state.history.length - 1,
        });
      }
    },

  // 添加组件
  addComponent: (component) => {
    set((state) => ({
      components: [...state.components, component],
    }));
    get().saveHistory();
  },
  
  // 创建文本组件（在指定位置）
  createTextComponent: (position: Position) => {
    const component: Component = {
      id: `comp-Text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'Text',
      position,
      size: { width: 300, height: 150 },
      content: { text: '' } as TextContent,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiGenerated: false,
      },
    };
    get().addComponent(component);
    get().setPendingTextComponent(false);
    
    // 自动聚焦到文本组件
    // 使用 requestAnimationFrame 确保组件已渲染
    requestAnimationFrame(() => {
      setTimeout(() => {
        get().setSelectedComponent(component.id);
        get().setEditMode('editing', component.id);
      }, 50);
    });
    
    return component;
  },

  // 更新组件
  updateComponent: (id, updates, skipHistory = false) => {
    set((state) => ({
      components: state.components.map((comp) =>
        comp.id === id
          ? {
              ...comp,
              ...updates,
              metadata: {
                ...comp.metadata,
                ...updates.metadata, // 合并 updates 中的 metadata 字段
                createdAt: comp.metadata?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            }
          : comp
      ),
    }));
    // 延迟保存历史记录，避免拖拽或编辑时频繁保存
    if (!skipHistory) {
      const isDragging = get().editState.mode === 'dragging';
      const isEditing = get().editState.mode === 'editing';
      // 只有在非拖拽且非编辑模式下才立即保存（编辑模式会在 blur 时保存）
      if (!isDragging && !isEditing) {
        get().saveHistory();
      }
    }
  },

  // 删除组件
  deleteComponent: (id) => {
    set((state) => ({
      components: state.components.filter((comp) => comp.id !== id),
    }));
    get().saveHistory();
  },

  // 设置画布缩放
  setCanvasZoom: (zoom) => set({ canvasZoom: zoom }),

  // 设置画布平移
  setCanvasPan: (pan) => set({ canvasPan: pan }),

  // 设置编辑模式
  setEditMode: (mode, componentId = null) => {
    const prevMode = get().editState.mode;
    set((state) => ({
      editState: {
        ...state.editState,
        mode,
        editingComponentId: componentId,
      },
    }));
    // 如果从拖拽模式退出，保存历史记录
    if (prevMode === 'dragging' && mode !== 'dragging') {
      get().saveHistory();
    }
    // 如果从编辑模式退出（从 editing 变为 idle），保存历史记录
    if (prevMode === 'editing' && mode === 'idle') {
      get().saveHistory();
    }
  },

  // 设置选中的组件
  setSelectedComponent: (componentId) =>
    set((state) => ({
      editState: {
        ...state.editState,
        selectedComponentId: componentId,
      },
    })),

  // 复制组件
  copyComponent: (id) => {
    const component = get().components.find(comp => comp.id === id);
    if (component) {
      set({ copiedComponent: component });
    }
  },

  // 粘贴组件
  pasteComponent: (position) => {
    const copiedComponent = get().copiedComponent;
    if (copiedComponent) {
      const newComponent: Component = {
        ...copiedComponent,
        id: `comp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        position: position || {
          x: copiedComponent.position.x + 20,
          y: copiedComponent.position.y + 20,
        },
        metadata: {
          ...copiedComponent.metadata,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      get().addComponent(newComponent);
      get().setSelectedComponent(newComponent.id);
      // addComponent 已经保存历史记录，这里不需要再保存
    }
  },

  // 获取复制的组件
  getCopiedComponent: () => get().copiedComponent,

  // 清空画布
  clearCanvas: () => {
    set({ components: [] });
    set({ editState: { mode: 'idle', editingComponentId: null, selectedComponentId: null } });
    get().saveHistory();
  },

  // AI Agent 添加组件
  addComponentFromAI: (type, content, position, size, agentNodeId) => {
    let defaultSize: Size;

    if (type === 'CreativeBrief') {
      defaultSize = { width: 660, height: 320 };
    } else if (type === 'StoryBoard') {
      // 根据 segments 数量计算宽度
      const storyBoardContent = content as StoryBoardContent;
      const segmentsCount = storyBoardContent.segments?.length || 4; // 默认 4 个
      const calculatedWidth = segmentsCount * 320 + (segmentsCount - 1) * 12 + 30;
      defaultSize = { width: calculatedWidth, height: 400 };
    } else {
      defaultSize = { width: 600, height: 400 };
    }

    const defaultPosition: Position = position || {
      x: Math.random() * 500 + 100,
      y: Math.random() * 500 + 100,
    };

    // 根据类型创建正确的内容类型
    let typedContent: CreativeBriefContent | StoryBoardContent | MarkdownContent;
    if (type === 'CreativeBrief') {
      typedContent = content as CreativeBriefContent;
    } else if (type === 'StoryBoard') {
      typedContent = content as StoryBoardContent;
    } else {
      typedContent = content as MarkdownContent;
    }

    const component: Component = {
      id: `comp-${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      position: defaultPosition,
      size: size || defaultSize,
      content: typedContent,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiGenerated: true,
        agentNodeId, // 添加 agentNodeId
      },
    };

    get().addComponent(component);
    return component.id; // 返回组件 ID
  },

  // 添加 loading 状态的 artifact 组件
  addLoadingArtifactComponent: (artifactType, agentNodeId, title, position) => {

    const defaultPosition: Position = position || {
      x: Math.random() * 500 + 100,
      y: Math.random() * 500 + 100,
    };

    // 创建 loading 状态的内容
    let loadingContent: CreativeBriefContent | StoryBoardContent | StoryBoardVideoContent | MarkdownContent;
    let componentType: ComponentType;

    if (artifactType === 'CreativeBrief') {
      componentType = 'CreativeBrief';
    } else if (artifactType === 'StoryBoard') {
      componentType = 'StoryBoard';
    } else if (artifactType === 'StoryBoardVideo') {
      componentType = 'StoryBoardVideo';
    } else {
      componentType = 'Markdown';
    }

    if (artifactType === 'CreativeBrief') {
      loadingContent = {
        description: 'Loading...',
        voiceoverScript: {
          defaultLanguageText: 'Loading...',
          targetLanguageText: 'Loading...',
        },
      } as CreativeBriefContent;
    } else if (artifactType === 'StoryBoard') {
      loadingContent = {
        segments: [],
      } as StoryBoardContent;
    } else if (artifactType === 'StoryBoardVideo') {
      loadingContent = {
        videoList: [],
      } as StoryBoardVideoContent;
    } else {
      loadingContent = {
        markdown: 'Loading...',
      } as MarkdownContent;
    }

    const defaultSize: Size = {
      width: artifactType === 'CreativeBrief' ? 660 : (artifactType === 'StoryBoard' ? (4 * 320 + 3 * 12) + 30 : (artifactType === 'StoryBoardVideo' ? (4 * 200 + 3 * 12) + 60 : 600)),
      height: artifactType === 'CreativeBrief' ? 320 : (artifactType === 'StoryBoard' ? 400 : (artifactType === 'StoryBoardVideo' ? 520 : 400)),
    };

    const component: Component = {
      id: `comp-${componentType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: componentType,
      position: defaultPosition,
      size: defaultSize,
      content: loadingContent,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        aiGenerated: true,
        agentNodeId,
        isLoading: true, // 标记为 loading 状态
        loadingStartTime: Date.now(), // 记录 loading 开始时间
        title: title || 'Loading...', // 保存组件标题
      },
    };

    get().addComponent(component);
    return component.id;
  },

  // 通过 agentNodeId 更新 artifact 组件数据
  updateArtifactComponent: (agentNodeId, content) => {
    const { components } = get();

    const targetComponent = components.find(
      (comp) => comp.metadata?.agentNodeId === agentNodeId
    );

    if (targetComponent) {
      const loadingStartTime = (targetComponent.metadata as { loadingStartTime?: number })?.loadingStartTime;
      const now = Date.now();
      const minLoadingDuration = 500; // 最小 loading 显示时间（毫秒）

      // 计算已经显示 loading 的时间
      const loadingDuration = loadingStartTime ? now - loadingStartTime : minLoadingDuration;

      // 如果 loading 显示时间不足，延迟更新
      const delay = Math.max(0, minLoadingDuration - loadingDuration);

      const doUpdate = () => {
        // 如果是 StoryBoard 类型，根据 segments 数量计算新的宽度
        let newSize: Size | undefined;
        if (targetComponent.type === 'StoryBoard') {
          const storyBoardContent = content as StoryBoardContent;
          const segmentsCount = storyBoardContent.segments?.length || 4;
          const calculatedWidth = segmentsCount * 320 + (segmentsCount - 1) * 12 + 30;
          newSize = { width: calculatedWidth, height: targetComponent.size.height };
        }

        const updates: Partial<Component> = {
          content: content as CreativeBriefContent | StoryBoardContent | MarkdownContent | ImageContent | VideoContent | TextContent,
          metadata: {
            createdAt: targetComponent.metadata?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            aiGenerated: targetComponent.metadata?.aiGenerated,
            agentNodeId: targetComponent.metadata?.agentNodeId,
            title: targetComponent.metadata?.title, // 保留 title
            isLoading: false, // 取消 loading 状态
          },
        };

        // 只在 newSize 有值时才添加 size
        if (newSize) {
          updates.size = newSize;
        }

        get().updateComponent(targetComponent.id, updates);
      };

      if (delay > 0) {
        setTimeout(doUpdate, delay);
      } else {
        doUpdate();
      }
    } else {
      console.warn('[CanvasStore] Component not found for agentNodeId:', agentNodeId);
    }
  },

  // 通过 agentNodeId 定位组件
  locateComponentByAgentId: (agentNodeId) => {
    const { components, setSelectedComponent, setCanvasPan, canvasZoom } = get();

    // 查找具有该 agentNodeId 的组件
    const targetComponent = components.find(
      (comp) => comp.metadata?.agentNodeId === agentNodeId
    );

    if (targetComponent) {
      // 选中组件
      setSelectedComponent(targetComponent.id);

      // 计算居中位置 - 将组件中心移到视口中心
      // 假设视口大小为 window.innerWidth 和 window.innerHeight
      const viewportCenterX = window.innerWidth / 2;
      const viewportCenterY = window.innerHeight / 2;

      // 组件中心位置
      const componentCenterX = (targetComponent.position.x + targetComponent.size.width / 2) * canvasZoom;
      const componentCenterY = (targetComponent.position.y + targetComponent.size.height / 2) * canvasZoom;

      // 计算需要的平移量
      const panX = viewportCenterX - componentCenterX;
      const panY = viewportCenterY - componentCenterY;

      // 设置画布平移
      setCanvasPan({ x: panX, y: panY });
    }
  },

  // 获取完整数据对象
  getCanvasData: () => {
    const state = get();
    return {
      version: '1.0.0',
      components: state.components,
      canvas: {
        zoom: state.canvasZoom,
        pan: state.canvasPan,
      },
    };
  },

  // 加载数据
  loadCanvasData: (data) => {
    set({
      components: data.components,
      canvasZoom: data.canvas.zoom,
      canvasPan: data.canvas.pan,
    });
    // 加载数据后保存初始历史记录
    get().saveHistory();
  },

  // 保存到服务端
  saveToServer: async () => {
    try {
      const data = get().getCanvasData();
      const projectId = get().currentProjectId;
      await api.saveCanvasData(data, projectId);
    } catch (error) {
      console.error('Failed to save canvas data to server:', error);
      throw error;
    }
  },

  // 从服务端加载
  loadFromServer: async () => {
    try {
      const projectId = get().currentProjectId;
      const data = await api.getCanvasData(projectId);
      get().loadCanvasData(data);
    } catch (error) {
      console.error('Failed to load canvas data from server:', error);
      throw error;
    }
  },

  // 初始化默认数据（强制初始化，不检查已有组件）
  initializeDefaultData: () => {
    // const now = new Date().toISOString();
    // 创建示例创意简报组件
    // const briefComponent: Component = {
    //   id: 'comp-brief-001',
    //   type: 'CreativeBrief',
    //   position: { x: 100, y: 100 },
    //   size: { width: 660, height: 320 },
    //   content: {
    //     description: '这一瞬间被定格在时光之中，仿佛一切都在轻快地跳跃着。气泡飞舞，色彩闪耀，每一口饮品都诉说着欢乐与清爽的故事。',
    //     voiceoverScript: {
    //       defaultLanguageText: '轻轻一口，气泡在舌尖跳舞。\n\n' +
    //         '甜与酸的完美平衡，就像生活中的小确幸。\n\n' +
    //         '第一口让你微笑，第二口让你思考，第三口让你爱上它。',
    //       targetLanguageText: 'Take a gentle sip, feel the bubbles dance on your tongue.\n\n' +
    //         'The perfect balance of sweet and sour, like little moments of happiness in life.\n\n' +
    //         'The first sip makes you smile, the second makes you think, the third makes you fall in love.'
    //     },
    //   },
    //   metadata: {
    //     createdAt: now,
    //     updatedAt: now,
    //     aiGenerated: false,
    //     title: '创意简报示例',
    //   },
    // };

    // // 创建示例分镜脚本组件
    // const storyboardComponent: Component = {
    //   id: 'comp-storyboard-001',
    //   type: 'StoryBoard',
    //   position: { x: 600, y: 100 },
    //   size: { width: 1346, height: 500 },
    //   content: {
    //     segments: [
    //       {
    //         index: 1,
    //         timeRange: '0–3s',
    //         label: 'Problem Hook',
    //         visuals: '第一视角，旧支架上的手机在过减速带时飞出，掉在脚垫上',
    //         voiceover: {
    //           defaultLanguageText: '每次过减速带，手机都会从支架上掉下来',
    //           targetLanguageText: 'Every time I go over a speed bump, my phone falls off the holder'
    //         },
    //         keyAction: '手机从支架掉落',
    //         shooting: '第一人称视角，车内拍摄',
    //         sound: '手机掉落的声音'
    //       },
    //       {
    //         index: 2,
    //         timeRange: '4–7s',
    //         label: 'Heighten Tension',
    //         visuals: '驾驶员频繁低头捡手机，险些发生事故',
    //         voiceover: {
    //           defaultLanguageText: '低头捡手机，差点就出事了',
    //           targetLanguageText: 'Reaching down for the phone, I almost crashed'
    //         },
    //         keyAction: '驾驶员低头捡手机',
    //         shooting: '侧面角度，展现危险场景',
    //         sound: '急刹车音效'
    //       },
    //       {
    //         index: 3,
    //         timeRange: '8–13s',
    //         label: 'Solution Reveal',
    //         visuals: '展示新款手机支架，演示多种安装方式和稳定性',
    //         voiceover: {
    //           defaultLanguageText: '直到我发现了这款手机支架，再也不用担心手机掉落',
    //           targetLanguageText: 'Until I found this phone holder, no more worrying about drops'
    //         },
    //         keyAction: '安装新支架并测试稳定性',
    //         shooting: '产品特写+使用场景',
    //         sound: '轻快的背景音乐'
    //       },
    //       {
    //         index: 4,
    //         timeRange: '14–18s',
    //         label: 'CTA',
    //         visuals: '展示产品购买链接和优惠信息',
    //         voiceover: {
    //           defaultLanguageText: '现在下单立享8折优惠，让驾驶更安全',
    //           targetLanguageText: '20% off now, make your drive safer'
    //         },
    //         keyAction: '显示购买按钮',
    //         shooting: '产品正面特写',
    //         sound: '提示音效',
    //         notes: '记得添加购买链接'
    //       }
    //     ]
    //   },
    //   metadata: {
    //     createdAt: now,
    //     updatedAt: now,
    //     aiGenerated: false,
    //     title: '分镜脚本示例',
    //   },
    // };

    // 创建分镜视频组件示例
    // const storyboardVideoComponent: Component = {
    //   id: 'comp-storyboard-video-001',
    //   type: 'StoryBoardVideo',
    //   position: { x: 600, y: 100 },
    //   size: { width: 896, height: 500 },
    //   content: {
    //     videoList: [
    //       {
    //         src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
    //         alt: '分镜视频片段1',
    //         fit: 'contain',
    //       },
    //       {
    //         src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
    //         alt: '分镜视频片段2',
    //         fit: 'contain',
    //       },
    //       {
    //         src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
    //         alt: '分镜视频片段3',
    //         fit: 'contain',
    //       },
    //       {
    //         src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
    //         alt: '分镜视频片段4',
    //         fit: 'contain',
    //       },
    //     ],
    //   },
    //   metadata: {
    //     createdAt: now,
    //     updatedAt: now,
    //     aiGenerated: false,
    //     title: '分镜视频示例',
    //   },
    // };

    // set({
    //   components: [storyboardVideoComponent],
    // });
    
    // 立即保存到服务端
    get().saveToServer().catch(error => {
      console.error('Failed to save initial data to server:', error);
    });
    // 初始化后保存历史记录
    get().saveHistory();
  },
  };
});

