// 组件类型
export type ComponentType = 'CreativeBrief' | 'StoryBoard' | 'StoryBoardVideo' | 'Markdown' | 'Image' | 'Video' | 'Text';

// 组件位置和大小
export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface BaseComponentContent {
  [key: string]: unknown;
}

// 创意简报组件内容
export interface CreativeBriefContent extends BaseComponentContent {
  description: string; // 简报描述（Story Summary 区域）
  voiceoverScript: {
    defaultLanguageText: string; // 默认语言口播词（通常是中文）
    targetLanguageText: string; // 目标语言口播词（通常是英文）
  };
}

// 分镜脚本组件内容
// 注意：StoryBoardSegment 的完整定义在 chat.ts 中
// 这里的 StoryBoardContent 直接使用 segments 数组
export interface StoryBoardContent extends BaseComponentContent {
  segments: Array<{
    index: number;
    timeRange: string;
    label?: string;
    visuals: string;
    voiceover: {
      defaultLanguageText: string;
      targetLanguageText: string;
    };
    keyAction: string;
    shooting: string;
    sound: string;
    notes?: string;
  }>;
}

// 分镜视频组件内容
export interface StoryBoardVideoContent extends BaseComponentContent {
  videoList: Array<{
    src: string; // 视频URL
    alt?: string; // 视频描述
    fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'; // 视频适配方式
  }>;
}

// Markdown 组件内容
export interface MarkdownContent extends BaseComponentContent {
  markdown: string;
}

// 图片组件内容
export interface ImageContent extends BaseComponentContent {
  src: string; // 图片URL
  alt?: string; // 图片描述
  fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'; // 图片适配方式
}

// 视频组件内容
export interface VideoContent extends BaseComponentContent {
  src: string; // 视频URL
  alt?: string; // 视频描述
  fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'; // 视频适配方式
  poster?: string; // 视频封面图URL
  autoplay?: boolean; // 自动播放
  loop?: boolean; // 循环播放
  muted?: boolean; // 静音
  controls?: boolean; // 显示控制条
}

// 文本组件内容
export interface TextContent extends BaseComponentContent {
  text: string; // 文本内容
}

// 组件数据
export interface Component {
  id: string;
  type: ComponentType;
  position: Position;
  size: Size;
  content: CreativeBriefContent | StoryBoardContent | StoryBoardVideoContent | MarkdownContent | ImageContent | VideoContent | TextContent;
  metadata?: {
    createdAt: string;
    updatedAt: string;
    aiGenerated?: boolean;
    agentNodeId?: string; // AI Agent 节点ID，用于在 Agent 面板中定位
    isLoading?: boolean; // 是否处于加载状态
    loadingStartTime?: number; // loading 开始时间（用于计算最小 loading 显示时间）
    title?: string; // 组件标题（来自 display.content.append 事件的 content.title）
  };
}

// 画布状态
export interface CanvasState {
  zoom: number;
  pan: Position;
}

// 完整数据对象
export interface CanvasData {
  version: string;
  components: Component[];
  canvas: CanvasState;
}

// AI Agent 响应类型
export interface AIResponse {
  type: ComponentType;
  content: BaseComponentContent;
  position?: Position;
  size?: Size;
}

// 编辑状态
export type EditMode = 'idle' | 'dragging' | 'editing' | 'resizing';

export interface EditState {
  mode: EditMode;
  editingComponentId: string | null;
  selectedComponentId: string | null;
}

