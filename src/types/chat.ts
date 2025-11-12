// 事件类型定义
export type ClientEvent = 
  | "user.message.send"
  | "user.interaction.respond"
  | "user.command.execute";

export type ServerEvent =
  | "display.content.append"
  | "display.plan.create"
  | "update.step.status"
  | "update.artifact.data"
  | "control.interaction.request"
  | "control.system.error"
  | "control.session.end"
  | "system.turn.start"
  | "system.turn.end";

export type UserCommandExecuteType = 'cancel' | 'retry' | 'stop';

export type ArtifactType = 'CreativeBrief' | 'StoryBoard' | 'StoryBoardVideo';

// Payload 类型定义
export interface UserMessageSendPayload {
  content: {
    text?: string;
    imageList?: string[];
    videoList?: string[];
    documentList?: string[];
  };
}

export interface UserCommandExecutePlayload {
  command: UserCommandExecuteType;
  params?: Record<string, unknown>;
}

export interface DisplayContentAppendTextPayload {
  streamState: "streaming" | "completed";
  content: {
    contentId: string;
    type: "text";
    text: string;
  };
}

export interface DisplayContentAppendArtifactPayload {
  streamState: "streaming" | "completed";
  content: {
    // contentId 主要用于定位插入位置，即 agentNodeId
    contentId: string;
    title: string;
    type: "artifact";
    stopReason: "end_turn | tool_use | error";
    artifactType: ArtifactType;
    dependArtifacts?: string[];
  };
}

export interface DisplayPlanCreatePayload {
  jobId: string;
  title: string;
  steps: Array<{
    stepId: string;
    title: string;
    status: "pending" | "running" | "completed" | "failed";
  }>;
}

export interface UpdateStepStatusPayload {
  stepId: string;
  status: "pending" | "running" | "completed" | "failed";
  message?: string;
  progress?: number | null;
}

// 创意简报数据结构
export interface CreativeBriefData {

  description: string; // 简报描述
  voiceoverScript: {
    defaultLanguageText: string; // 默认语言口播词
    targetLanguageText: string; // 目标语言口播词
  }

  // agent panel 相关数据
  agentPanelData?: {
    title: string;
    name: string;
    nextStep?: string;
  };
  
}

export interface StoryBoardSegment {
  // 头部信息
  index: number;                 // 1,2,3,4...
  timeRange: string;             // "0–3s"
  label?: string;                // "Problem Hook" 等
  // 内容区块
  visuals: string;               // 画面描述
  voiceover: {
    defaultLanguageText: string; // 默认语言口播词
    targetLanguageText: string;  // 目标语言口播词
  };
  keyAction: string;             // 关键动作
  shooting: string;  // 机位/镜头信息
  sound: string;              // 音效/音乐
  notes?: string;
}

// 分镜脚本数据结构
export interface StoryBoardData {
  segments: StoryBoardSegment[];
  // agent panel 相关数据
  agentPanelData?: {
    title: string;
    name: string;
    nextStep?: string;
  };
}

// 分镜视频数据结构
export interface StoryBoardVideoData {
  videoList: {
    src: string; // 视频URL
    alt?: string; // 视频描述
    fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down'; // 视频适配方式
  }[];
  agentPanelData?: {
    title: string;
    name: string;
    nextStep?: string;
  };
}

export interface UpdateArtifactDataPayload {
  content: {
    contentId: string;
    artifactType: ArtifactType;
    usage: number;
    data: CreativeBriefData | StoryBoardData | StoryBoardVideoData | Record<string, unknown>;
  }
}

// Payload 联合类型
export type MessagePayload = 
  | UserMessageSendPayload
  | DisplayContentAppendTextPayload
  | DisplayContentAppendArtifactPayload
  | DisplayPlanCreatePayload
  | UpdateStepStatusPayload
  | UpdateArtifactDataPayload
  | UserCommandExecutePlayload
  | Record<string, unknown>;

// 统一消息结构，兼容 history 和实时消息
export interface UnifiedMessage {
  timestamp: number;
  metadata: {
    chatId: string;
    projectId: string;
    branchId: string | null;
    actionId: string | null;
    stepId: string | null;
    version: number;
    threadId?: string | null;
    language: string | null;
  };
  source: "server" | "client";
  event: string;
  payload: MessagePayload;
  id?: string;
}

// 步骤状态
export interface Step {
  stepId: string;
  title: string;
  status: "pending" | "running" | "completed" | "failed";
  message?: string;
  progress?: number | null;
}

// 计划状态
export interface PlanState {
  jobId: string;
  title: string;
  steps: Map<string, StepState>;
  createdAt: number;
  updatedAt: number;
}

export interface StepState {
  stepId: string;
  title: string;
  status: "pending" | "running" | "completed" | "failed";
  message?: string;
  progress?: number | null;
  updatedAt: number;
}

// Artifact 状态
export interface ArtifactState {
  artifactId: string;
  type: string;
  title: string;
  data: Record<string, unknown> | null;
  createdAt: number;
  updatedAt: number;
}

export interface WebSocketState {
  connected: boolean;
  connecting: boolean;
  error: string | null;
  reconnectAttempts: number;
  lastPingTime: number | null;
}

export interface WebSocketClientMessage extends UnifiedMessage {
  source: 'client';
}

export interface WebSocketServerMessage extends UnifiedMessage {
  source: 'server';
}


export interface ChatListResponse {
  page: number;
  total: number;
  pageSize: number;
  data: Array<{
    id: string | number;
    projectId: string | number;
    title: string;
    updateTimestamp: number;
  }>;
}
