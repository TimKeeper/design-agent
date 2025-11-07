# AI 协作项目 WebSocket 前端技术分析文档

## 1. 概述

本文档描述了 AI 协作项目中 WebSocket 通信的前端技术实现方案，包括消息结构定义、事件类型处理、渲染机制以及实现建议。

## 2. WebSocket 消息通用结构

所有 WebSocket 消息都遵循以下通用结构：

```typescript
interface WSMessage {
  metadata: {
    chatId: string;        // UUID，会话标识
    projectId: string;     // UUID，项目标识
    jobId: string;         // UUID，任务标识
    actionId: string;      // UUID，操作标识
    stepId: string;        // UUID，步骤标识
    version: number;       // 版本号，当前为 1
  };
  source: "server" | "client";  // 消息来源
  event: string;           // 事件类型
  payload: any;            // 根据 event 类型定义不同的 payload 结构
}
```

### 2.1 Metadata 字段说明

- **chatId**: 标识当前聊天会话，用于区分不同的对话上下文
- **projectId**: 标识所属项目，支持多项目场景
- **jobId**: 标识当前执行的任务，一个任务可能包含多个步骤
- **actionId**: 标识具体的操作动作
- **stepId**: 标识任务中的具体步骤，与 `update.step.status` 事件配合使用
- **version**: 协议版本号，用于后续协议升级兼容

## 3. 事件类型分类

### 3.1 客户端事件（Client Events）

客户端向服务端发送的事件类型：

| 事件类型 | 说明 | 用途 |
|---------|------|------|
| `user.message.send` | 用户发送消息 | 用户输入文本、图片、视频、文档等多媒体内容 |
| `user.interaction.respond` | 用户交互响应 | 响应用户交互请求（如按钮点击、选择等） |
| `user.command.execute` | 用户命令执行 | 执行用户命令（如撤销、重试等） |

### 3.2 服务端事件（Server Events）

服务端向客户端推送的事件类型：

| 事件类型 | 说明 | 用途 |
|---------|------|------|
| `display.content.append` | 追加内容显示 | 流式追加文本内容或插入自定义节点占位符 |
| `display.plan.create` | 创建计划 | 创建任务执行计划，显示步骤清单 |
| `update.step.status` | 更新步骤状态 | 更新计划中某个步骤的执行状态和进度 |
| `update.artifact.data` | 更新自定义节点数据 | 更新自定义节点（artifact）的具体数据内容 |
| `control.interaction.request` | 请求用户交互 | 请求用户进行交互操作（如确认、选择等） |
| `control.system.error` | 系统错误 | 通知系统错误信息 |
| `control.session.end` | 会话结束 | 通知会话已结束 |

## 4. Payload 结构定义

### 4.1 客户端事件 Payload

#### 4.1.1 user.message.send

用户发送消息时的 payload 结构：

```typescript
interface UserMessageSendPayload {
  content: {
    text?: string;                    // 文本内容
    imageList?: string[];             // 图片 URL 列表
    videoList?: string[];             // 视频 URL 列表
    documentList?: string[];          // 文档 URL 列表
  };
}
```

**实现要点**：
- 支持纯文本、图片、视频、文档的单独或组合发送
- 前端需要在上传文件后获取 URL，再通过 WebSocket 发送
- 建议对文件大小和类型进行校验

### 4.2 服务端事件 Payload

#### 4.2.1 display.content.append (type: text)

流式追加文本内容：

```typescript
interface DisplayContentAppendTextPayload {
  streamState: "streaming" | "completed";  // 流式状态
  content: {
    contentId: string;                // 内容唯一标识
    type: "text";                     // 内容类型
    text: string;                     // 文本内容
    reasoning?: {                     // 推理过程（预留字段，暂不实现）
      text: string;
      references: Array<{
        artifactId: string;
        text: string;
      }>;
    };
  };
}
```

**实现要点**：
- `streamState` 为 `streaming` 时，需要将 `text` 内容追加到已有内容后面，实现流式渲染效果
- `streamState` 为 `completed` 时，表示该段内容已完整接收
- 前端需要维护一个内容缓冲区，按 `contentId` 组织内容
- 流式渲染时可以使用打字机效果或直接追加文本

#### 4.2.2 display.content.append (type: artifact)

插入自定义节点占位符：

```typescript
interface DisplayContentAppendArtifactPayload {
  streamState: "streaming" | "completed";
  content: {
    type: "artifact";
    artifactId: string;              // 自定义节点唯一标识
  };
}
```

**实现要点**：
- 收到此事件后，在聊天面板中插入一个占位符节点
- 占位符可以显示加载状态（如骨架屏、加载动画）
- 等待后续的 `update.artifact.data` 事件来填充实际数据
- 占位符应该包含 `artifactId` 标识，便于后续更新

#### 4.2.3 display.plan.create

创建任务执行计划：

```typescript
interface DisplayPlanCreatePayload {
  jobId: string;                      // 任务标识
  title: string;                      // 计划标题
  steps: Array<{
    stepId: string;                   // 步骤唯一标识
    title: string;                    // 步骤标题
    status: "pending" | "running" | "completed" | "failed";
  }>;
}
```

**渲染要求**：
- 在 Agent 聊天面板中渲染为**带勾选标记的清单样式**
- 显示格式：`"X of Y Done"`（如 "4 of 4 Done"）
- 每个步骤显示为清单项，带有状态图标：
  - `pending`: 未开始状态（灰色圆圈或未勾选图标）
  - `running`: 执行中状态（加载动画或进度指示器）
  - `completed`: 已完成状态（绿色勾选图标 ✓）
  - `failed`: 失败状态（红色错误图标 ✗）
- 已完成步骤显示绿色勾选标记
- 整体采用深色主题风格
- 清单项应该清晰易读，支持状态实时更新

**实现要点**：
- 使用 `jobId` 作为计划的唯一标识，同一 `jobId` 的计划应该替换而非追加
- 步骤状态通过 `update.step.status` 事件实时更新
- 前端需要维护计划的状态映射：`Map<jobId, PlanState>`
- 渲染组件应该支持状态动画过渡

#### 4.2.4 update.step.status

更新计划步骤状态：

```typescript
interface UpdateStepStatusPayload {
  stepId: string;                     // 步骤标识
  status: "pending" | "running" | "completed" | "failed";
  message?: string;                   // 状态消息（如 "正在分析您的商品..."）
  progress?: number | null;           // 进度百分比（0-100），null 表示无进度信息
}
```

**实现要点**：
- 根据 `stepId` 找到对应的步骤并更新状态
- 如果提供了 `message`，可以在步骤下方显示状态消息
- 如果提供了 `progress`，可以显示进度条
- 状态更新应该有平滑的动画过渡效果
- 需要与 `display.plan.create` 中的步骤列表关联

#### 4.2.5 update.artifact.data

更新自定义节点数据：

```typescript
interface UpdateArtifactDataPayload {
  artifactId: string;                 // 自定义节点标识
  type: string;                       // 节点类型（如 "product_analysis_report"）
  title: string;                      // 节点标题
  data: any;                          // 根据不同的 type 定义不同的数据结构
}
```

**示例数据结构（product_analysis_report）**：
```typescript
interface ProductAnalysisReportData {
  imageUrl: string;                   // 产品图片
  keyFeatures: string[];              // 关键特性列表
  targetAudience: string;             // 目标受众
  designStyle: string;                // 设计风格
  sellingPoints: string[];            // 卖点列表
  summary: string;                    // 总结
}
```

**渲染建议**：
自定义节点（artifact）的渲染效果可以设计为：

1. **卡片式布局**：
   - 使用卡片容器，包含标题和内容区域
   - 支持折叠/展开功能
   - 深色主题，与整体 UI 风格一致

2. **产品分析报告节点**：
   - 顶部显示产品图片（支持预览/放大）
   - 关键特性以标签或列表形式展示
   - 目标受众、设计风格以信息卡片形式展示
   - 卖点以高亮列表展示
   - 总结文本区域

3. **通用渲染策略**：
   - 根据 `type` 字段动态选择渲染组件
   - 支持多种 artifact 类型（产品分析报告、竞品分析、创意简报等）
   - 每个类型可以有自己的专用渲染组件
   - 未识别的类型可以降级为通用 JSON 展示

4. **交互功能**：
   - 支持复制内容
   - 支持导出（如导出为图片、PDF）
   - 支持编辑（如果允许）
   - 支持引用链接（如 reasoning 中的 references）

**实现要点**：
- 根据 `artifactId` 找到对应的占位符节点并替换为实际内容
- 使用 `type` 字段路由到不同的渲染组件
- 支持数据增量更新（如果同一 artifact 多次更新）
- 渲染组件应该支持响应式布局

## 5. 历史记录与二次渲染兼容方案

### 5.1 概述

当用户打开会话框时，需要通过 HTTP 请求获取历史记录。历史记录应该与 WebSocket 实时消息保持**完全一致的渲染效果**。这要求：

1. **数据格式统一**：历史记录 API 返回的数据格式应该与 WebSocket 消息格式保持一致
2. **渲染逻辑统一**：历史记录和实时消息使用相同的渲染组件和逻辑
3. **状态恢复**：历史记录加载后，需要恢复完整的状态（如计划的步骤状态、artifact 的完整数据）
4. **数据合并**：历史记录加载后，新的 WebSocket 消息应该正确合并到现有消息列表中

### 5.2 历史记录 API 数据结构

建议历史记录 API 返回的数据结构与 WebSocket 消息格式保持一致：

```typescript
// HTTP GET /api/chats/{chatId}/messages
interface HistoryMessagesResponse {
  chatId: string;
  messages: HistoryMessage[];
}

// 历史消息结构（与 WebSocket 消息结构一致）
interface HistoryMessage {
  id: string;                    // 消息唯一标识
  timestamp: number;              // 时间戳
  metadata: {
    chatId: string;
    projectId: string;
    jobId: string | null;
    actionId: string | null;
    stepId: string | null;
    version: number;
  };
  source: "server" | "client";
  event: string;
  payload: any;                  // 与 WebSocket payload 结构一致
}
```

### 5.3 数据格式统一与转换

#### 5.3.1 统一的消息模型

定义统一的消息模型，同时支持 WebSocket 实时消息和历史记录：

```typescript
interface UnifiedMessage {
  id: string;                    // 消息唯一标识（历史记录用 id，WebSocket 可用 timestamp + contentId）
  timestamp: number;              // 时间戳，用于排序
  source: "server" | "client";
  event: string;
  payload: any;
  metadata: {
    chatId: string;
    projectId: string;
    jobId: string | null;
    actionId: string | null;
    stepId: string | null;
    version: number;
  };
  
  // 渲染相关字段
  renderType: "text" | "plan" | "artifact" | "system" | "user";
  content?: {
    // 文本内容（display.content.append type: text）
    contentId?: string;
    text?: string;
    streamState?: "streaming" | "completed";
    
    // 计划内容（display.plan.create）
    jobId?: string;
    planTitle?: string;
    steps?: Step[];
    
    // 自定义节点（display.content.append type: artifact）
    artifactId?: string;
    artifactType?: string;
    artifactTitle?: string;
    artifactData?: any;
  };
}
```

#### 5.3.2 消息转换函数

将 WebSocket 消息和历史记录转换为统一的消息模型：

```typescript
// WebSocket 消息转换
function convertWSMessageToUnified(wsMessage: WSMessage): UnifiedMessage {
  const { metadata, source, event, payload } = wsMessage;
  
  // 根据 event 类型提取渲染信息
  let renderType: UnifiedMessage["renderType"] = "system";
  let content: UnifiedMessage["content"] = {};
  
  if (event === "display.content.append") {
    if (payload.content.type === "text") {
      renderType = "text";
      content = {
        contentId: payload.content.contentId,
        text: payload.content.text,
        streamState: payload.streamState,
      };
    } else if (payload.content.type === "artifact") {
      renderType = "artifact";
      content = {
        artifactId: payload.content.artifactId,
      };
    }
  } else if (event === "display.plan.create") {
    renderType = "plan";
    content = {
      jobId: payload.jobId,
      planTitle: payload.title,
      steps: payload.steps,
    };
  } else if (source === "client" && event === "user.message.send") {
    renderType = "user";
  }
  
  return {
    id: `${metadata.chatId}-${Date.now()}-${Math.random()}`,
    timestamp: Date.now(),
    source,
    event,
    payload,
    metadata,
    renderType,
    content,
  };
}

// 历史记录消息转换
function convertHistoryMessageToUnified(historyMessage: HistoryMessage): UnifiedMessage {
  // 历史记录已经是完整状态，直接转换
  const unified = convertWSMessageToUnified(historyMessage);
  unified.id = historyMessage.id;
  unified.timestamp = historyMessage.timestamp;
  
  // 历史记录中的消息都是已完成状态
  if (unified.content?.streamState) {
    unified.content.streamState = "completed";
  }
  
  return unified;
}
```

### 5.4 状态恢复机制

历史记录加载后，需要恢复完整的状态信息：

#### 5.4.1 计划状态恢复

历史记录中可能包含多个与计划相关的事件：
- `display.plan.create`：创建计划
- `update.step.status`：更新步骤状态（可能有多次）

需要将这些事件合并，恢复完整的计划状态：

```typescript
interface PlanState {
  jobId: string;
  title: string;
  steps: Map<string, StepState>;  // key: stepId
  createdAt: number;
  updatedAt: number;
}

interface StepState {
  stepId: string;
  title: string;
  status: "pending" | "running" | "completed" | "failed";
  message?: string;
  progress?: number | null;
  updatedAt: number;
}

// 从历史记录恢复计划状态
function restorePlanStateFromHistory(messages: UnifiedMessage[]): Map<string, PlanState> {
  const plans = new Map<string, PlanState>();
  
  for (const message of messages) {
    if (message.event === "display.plan.create") {
      const { jobId, planTitle, steps } = message.content!;
      const planState: PlanState = {
        jobId: jobId!,
        title: planTitle!,
        steps: new Map(),
        createdAt: message.timestamp,
        updatedAt: message.timestamp,
      };
      
      // 初始化步骤状态
      for (const step of steps!) {
        planState.steps.set(step.stepId, {
          stepId: step.stepId,
          title: step.title,
          status: step.status,
          updatedAt: message.timestamp,
        });
      }
      
      plans.set(jobId!, planState);
    } else if (message.event === "update.step.status") {
      const { stepId, status, message: statusMessage, progress } = message.payload;
      const jobId = message.metadata.jobId;
      
      if (jobId && plans.has(jobId)) {
        const plan = plans.get(jobId)!;
        if (plan.steps.has(stepId)) {
          const step = plan.steps.get(stepId)!;
          step.status = status;
          step.message = statusMessage;
          step.progress = progress;
          step.updatedAt = message.timestamp;
          plan.updatedAt = message.timestamp;
        }
      }
    }
  }
  
  return plans;
}
```

#### 5.4.2 Artifact 数据恢复

历史记录中可能包含：
- `display.content.append` (type: artifact)：插入占位符
- `update.artifact.data`：更新数据

需要将这两者关联，恢复完整的 artifact 数据：

```typescript
interface ArtifactState {
  artifactId: string;
  type: string;
  title: string;
  data: any;
  createdAt: number;
  updatedAt: number;
}

// 从历史记录恢复 artifact 状态
function restoreArtifactStateFromHistory(messages: UnifiedMessage[]): Map<string, ArtifactState> {
  const artifacts = new Map<string, ArtifactState>();
  
  for (const message of messages) {
    if (message.event === "display.content.append" && 
        message.content?.artifactId) {
      const artifactId = message.content.artifactId;
      // 创建占位符状态
      artifacts.set(artifactId, {
        artifactId,
        type: "unknown",
        title: "",
        data: null,
        createdAt: message.timestamp,
        updatedAt: message.timestamp,
      });
    } else if (message.event === "update.artifact.data") {
      const { artifactId, type, title, data } = message.payload;
      
      if (artifacts.has(artifactId)) {
        const artifact = artifacts.get(artifactId)!;
        artifact.type = type;
        artifact.title = title;
        artifact.data = data;
        artifact.updatedAt = message.timestamp;
      } else {
        // 如果占位符不存在，直接创建完整状态
        artifacts.set(artifactId, {
          artifactId,
          type,
          title,
          data,
          createdAt: message.timestamp,
          updatedAt: message.timestamp,
        });
      }
    }
  }
  
  return artifacts;
}
```

#### 5.4.3 文本内容合并

历史记录中的文本内容可能来自多个 `display.content.append` 事件（相同 `contentId`），需要合并：

```typescript
// 合并相同 contentId 的文本内容
function mergeTextContent(messages: UnifiedMessage[]): Map<string, string> {
  const textContents = new Map<string, string>();
  
  for (const message of messages) {
    if (message.event === "display.content.append" && 
        message.content?.contentId && 
        message.content?.text) {
      const { contentId, text } = message.content;
      
      if (textContents.has(contentId)) {
        // 追加文本（按时间戳排序后应该已经是正确的顺序）
        textContents.set(contentId, textContents.get(contentId)! + text);
      } else {
        textContents.set(contentId, text);
      }
    }
  }
  
  return textContents;
}
```

### 5.5 历史记录加载流程

```typescript
async function loadChatHistory(chatId: string) {
  // 1. 显示加载状态
  setLoading(true);
  
  try {
    // 2. 获取历史记录
    const response = await fetch(`/api/chats/${chatId}/messages`);
    const { messages: historyMessages } = await response.json();
    
    // 3. 转换为统一消息格式
    const unifiedMessages = historyMessages.map(convertHistoryMessageToUnified);
    
    // 4. 按时间戳排序
    unifiedMessages.sort((a, b) => a.timestamp - b.timestamp);
    
    // 5. 恢复状态
    const plans = restorePlanStateFromHistory(unifiedMessages);
    const artifacts = restoreArtifactStateFromHistory(unifiedMessages);
    const textContents = mergeTextContent(unifiedMessages);
    
    // 6. 更新消息中的内容（合并文本、关联 artifact 数据）
    const enrichedMessages = unifiedMessages.map(msg => {
      // 合并文本内容
      if (msg.content?.contentId && textContents.has(msg.content.contentId)) {
        msg.content.text = textContents.get(msg.content.contentId)!;
        msg.content.streamState = "completed";
      }
      
      // 关联 artifact 数据
      if (msg.content?.artifactId && artifacts.has(msg.content.artifactId)) {
        const artifact = artifacts.get(msg.content.artifactId)!;
        msg.content.artifactType = artifact.type;
        msg.content.artifactTitle = artifact.title;
        msg.content.artifactData = artifact.data;
      }
      
      // 关联计划数据
      if (msg.content?.jobId && plans.has(msg.content.jobId)) {
        const plan = plans.get(msg.content.jobId)!;
        msg.content.planTitle = plan.title;
        msg.content.steps = Array.from(plan.steps.values());
      }
      
      return msg;
    });
    
    // 7. 更新状态管理
    setMessages(enrichedMessages);
    setPlans(plans);
    setArtifacts(artifacts);
    
  } catch (error) {
    console.error("Failed to load chat history:", error);
    // 错误处理
  } finally {
    setLoading(false);
  }
}
```

### 5.6 WebSocket 消息与历史记录合并

历史记录加载后，新的 WebSocket 消息需要正确合并：

```typescript
function handleWSMessage(wsMessage: WSMessage) {
  const unifiedMessage = convertWSMessageToUnified(wsMessage);
  
  // 检查消息是否已存在（基于时间戳和内容特征）
  const existingIndex = messages.findIndex(msg => {
    // 对于文本内容，检查 contentId 和时间戳
    if (msg.content?.contentId && unifiedMessage.content?.contentId) {
      return msg.content.contentId === unifiedMessage.content.contentId &&
             Math.abs(msg.timestamp - unifiedMessage.timestamp) < 1000;
    }
    // 对于其他类型，检查 event 和时间戳
    return msg.event === unifiedMessage.event &&
           Math.abs(msg.timestamp - unifiedMessage.timestamp) < 1000;
  });
  
  if (existingIndex >= 0) {
    // 更新现有消息（流式追加文本）
    const existing = messages[existingIndex];
    if (unifiedMessage.content?.text && existing.content?.text) {
      existing.content.text += unifiedMessage.content.text;
      existing.content.streamState = unifiedMessage.content.streamState;
    }
    // 更新状态
    updateMessage(existingIndex, existing);
  } else {
    // 添加新消息
    addMessage(unifiedMessage);
  }
  
  // 更新相关状态（计划、artifact）
  updateRelatedStates(unifiedMessage);
}
```

### 5.7 渲染组件统一

确保历史记录和实时消息使用相同的渲染组件：

```typescript
// AgentMessage 组件统一处理
function AgentMessage({ message }: { message: UnifiedMessage }) {
  switch (message.renderType) {
    case "text":
      return <TextContent 
        contentId={message.content?.contentId} 
        text={message.content?.text || ""} 
        streamState={message.content?.streamState || "completed"}
      />;
      
    case "plan":
      return <PlanContent 
        jobId={message.content?.jobId || ""}
        title={message.content?.planTitle || ""}
        steps={message.content?.steps || []}
      />;
      
    case "artifact":
      return <ArtifactContent 
        artifactId={message.content?.artifactId || ""}
        type={message.content?.artifactType || "unknown"}
        title={message.content?.artifactTitle || ""}
        data={message.content?.artifactData}
        isLoading={!message.content?.artifactData}
      />;
      
    default:
      return <SystemMessage message={message} />;
  }
}
```

### 5.8 实现要点总结

1. **数据格式统一**：
   - 历史记录 API 返回格式与 WebSocket 消息格式保持一致
   - 使用统一的消息模型（UnifiedMessage）

2. **状态恢复**：
   - 从历史记录中恢复计划状态（合并 create 和 update 事件）
   - 从历史记录中恢复 artifact 数据（关联占位符和数据更新）
   - 合并相同 contentId 的文本内容

3. **渲染统一**：
   - 历史记录和实时消息使用相同的渲染组件
   - 历史记录中的消息标记为 `completed` 状态（不显示流式效果）

4. **数据合并**：
   - WebSocket 新消息与历史记录正确合并
   - 避免重复消息
   - 支持流式追加文本

5. **性能优化**：
   - 历史记录按需加载（分页）
   - 虚拟滚动支持大量历史消息
   - 状态恢复使用 Map 数据结构提高查找效率

## 6. 前端实现架构建议

### 6.1 消息处理流程

```
历史记录加载流程：
HTTP 请求获取历史记录
    ↓
转换为统一消息格式
    ↓
恢复状态（计划、artifact、文本合并）
    ↓
更新状态管理
    ↓
UI 渲染（使用统一组件）

WebSocket 实时消息流程：
WebSocket 消息接收
    ↓
消息解析与验证
    ↓
转换为统一消息格式
    ↓
与现有消息合并
    ↓
事件路由分发
    ↓
状态管理更新
    ↓
UI 渲染更新（使用统一组件）
```

### 6.2 状态管理设计

建议使用状态管理库（如 Redux、Zustand、Pinia）维护以下状态：

```typescript
interface ChatState {
  // 当前会话信息
  currentChat: {
    chatId: string;
    projectId: string;
    jobId: string | null;
  };
  
  // 消息列表（统一格式）
  messages: UnifiedMessage[];
  
  // 计划状态映射
  plans: Map<string, PlanState>;
  
  // 自定义节点数据映射
  artifacts: Map<string, ArtifactState>;
  
  // WebSocket 连接状态
  wsStatus: "connecting" | "connected" | "disconnected" | "error";
  
  // 历史记录加载状态
  historyLoading: boolean;
  historyLoaded: boolean;
  historyError: Error | null;
}
```

### 6.3 组件结构建议

```
ChatContainer
├── MessageList
│   ├── UserMessage
│   ├── AgentMessage
│   │   ├── TextContent        (display.content.append type: text)
│   │   ├── PlanContent        (display.plan.create)
│   │   └── ArtifactContent    (display.content.append type: artifact)
│   └── SystemMessage          (control.system.error, control.session.end)
└── InputArea
    └── MessageInput           (user.message.send)
```

### 6.4 关键组件实现

#### 6.4.1 PlanContent 组件

负责渲染 `display.plan.create` 的计划清单：

```typescript
interface PlanContentProps {
  jobId: string;
  title: string;
  steps: Step[];
  onStepUpdate?: (stepId: string, status: StepStatus) => void;
}

// 渲染要点：
// 1. 显示 "X of Y Done" 标题
// 2. 渲染步骤清单，每个步骤带状态图标
// 3. 支持状态实时更新
// 4. 深色主题，绿色勾选标记
```

#### 6.4.2 ArtifactContent 组件

负责渲染自定义节点：

```typescript
interface ArtifactContentProps {
  artifactId: string;
  type: string;
  title: string;
  data: any;
  isLoading?: boolean;
}

// 渲染要点：
// 1. 根据 type 路由到不同的渲染组件
// 2. 支持加载状态（占位符）
// 3. 卡片式布局，支持折叠/展开
// 4. 响应式设计
```

#### 6.4.3 TextContent 组件

负责流式渲染文本内容：

```typescript
interface TextContentProps {
  contentId: string;
  text: string;
  streamState: "streaming" | "completed";
}

// 渲染要点：
// 1. 支持流式追加文本
// 2. 打字机效果（可选）
// 3. 支持 Markdown 渲染（如果文本包含 Markdown）
```

## 6. 技术实现细节

### 6.1 WebSocket 连接管理

- 实现自动重连机制
- 处理连接断开和错误情况
- 实现心跳检测保持连接活跃
- 支持消息队列（离线时缓存消息）

### 6.2 消息处理

- 实现消息去重（基于消息 ID 或时间戳）
- 处理消息乱序问题（使用序列号或时间戳排序）
- 实现消息确认机制（可选）

### 6.3 性能优化

- 虚拟滚动（消息列表较长时）
- 内容懒加载（artifact 数据较大时）
- 防抖/节流（状态更新频繁时）
- 内存管理（及时清理不再使用的数据）

### 6.4 错误处理

- 网络错误处理
- 消息解析错误处理
- 渲染错误边界（React Error Boundary）
- 用户友好的错误提示

## 7. 开发建议

### 7.1 类型定义

建议使用 TypeScript 定义完整的类型系统：

```typescript
// 定义所有事件类型
type ClientEvent = 
  | "user.message.send"
  | "user.interaction.respond"
  | "user.command.execute";

type ServerEvent =
  | "display.content.append"
  | "display.plan.create"
  | "update.step.status"
  | "update.artifact.data"
  | "control.interaction.request"
  | "control.system.error"
  | "control.session.end";

// 定义类型守卫函数
function isServerEvent(event: string): event is ServerEvent {
  return [
    "display.content.append",
    "display.plan.create",
    "update.step.status",
    "update.artifact.data",
    "control.interaction.request",
    "control.system.error",
    "control.session.end"
  ].includes(event);
}
```

### 7.2 测试建议

- 单元测试：测试消息解析、状态更新逻辑
- 集成测试：测试 WebSocket 消息处理流程
- E2E 测试：测试完整的用户交互流程
- Mock 数据：使用 `chatMessageMock.ts` 和 `chatWsMock.ts` 进行开发测试

### 7.3 开发工具

- WebSocket 调试工具（如 WebSocket King）
- React DevTools（状态调试）
- 网络监控工具（消息流量分析）

## 8. 总结

本文档详细描述了 AI 协作项目 WebSocket 通信的前端实现方案。关键要点：

1. **消息结构**：统一的 WebSocket 消息格式，包含 metadata、source、event、payload
2. **事件驱动**：通过不同的事件类型实现功能解耦
3. **流式渲染**：支持文本内容的流式追加显示
4. **计划清单**：`display.plan.create` 渲染为带勾选标记的清单，支持状态实时更新
5. **自定义节点**：`artifact` 支持多种类型的自定义渲染，提供丰富的展示效果
6. **状态管理**：合理设计状态结构，支持实时更新和状态同步
7. **二次渲染兼容**：
   - 历史记录 API 与 WebSocket 消息格式统一
   - 使用统一的消息模型（UnifiedMessage）同时支持实时消息和历史记录
   - 完整的状态恢复机制（计划状态、artifact 数据、文本合并）
   - 统一的渲染组件，确保历史记录和实时消息渲染效果一致
   - WebSocket 新消息与历史记录的正确合并策略

按照本文档的规范实现，可以构建一个功能完整、用户体验良好的 AI 协作聊天界面，同时支持实时通信和历史记录查看，两者渲染效果完全一致。

