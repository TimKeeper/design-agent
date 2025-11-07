// 组件类型
export type ComponentType = 'VoiceoverScript' | 'StoryBoard' | 'Markdown' | 'Image' | 'Video' | 'Text';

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

// 口播词组件内容
export interface VoiceoverScriptContent extends BaseComponentContent {
  chinese: string;
  english: string;
  points?: number;
}

// 分镜脚本组件内容
export interface StoryBoardSegment {
  timeRange: string;
  title: string;
  storySummary: string;
  visuals?: string;
  problemHighlight?: string;
}

export interface StoryBoardContent extends BaseComponentContent {
  segments: StoryBoardSegment[];
  scriptId?: string;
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
  content: VoiceoverScriptContent | StoryBoardContent | MarkdownContent | ImageContent | VideoContent | TextContent;
  metadata?: {
    createdAt: string;
    updatedAt: string;
    aiGenerated?: boolean;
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

