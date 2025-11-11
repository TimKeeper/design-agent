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

export type ArtifactType = 'CreativeBrief' | 'StoryBoard';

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
  // 默认语言对应的数据
  defaultLanguageData: {
    briefId: string; // 简报ID，如 HM-CB-001
    title: string; // 简报标题，如"荒漠求生主题简报"
    storySummaryTitle: string; // 故事概要标题

    // 核心内容
    storySummary: string; // 故事概要（英文描述）
    voiceoverScript: string; // 口播词（中文，可以包含换行符）
  };

  // 目标语言对应的数据
  targetLanguageData: {
    briefId: string;
    title: string;
    storySummaryTitle: string;
    storySummary: string;
    voiceoverScript: string;
  };

  // agent panel 相关数据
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
    data: CreativeBriefData | Record<string, unknown>;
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
