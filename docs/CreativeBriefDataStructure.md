# 创意简报数据结构文档

## 📋 概述

创意简报（Creative Brief）是一个支持在 **AI Agent 面板**和**画布组件**之间共享的数据结构。本文档描述了数据结构设计、使用方式和示例代码。

---

## 🏗️ 数据结构

### 1. Agent 端数据结构 (`CreativeBriefData`)

位置：`src/types/chat.ts`

```typescript
export interface CreativeBriefData {
  // 基本信息
  briefId: string;        // 简报ID，如 "HM-CB-001"
  title: string;          // 简报标题，如 "荒漠求生主题简报"
  description?: string;   // 简要描述

  // 核心内容
  storySummary: string;        // 故事概要（英文）
  voiceoverScript: string;     // 口播词（中文，可以包含换行符）
}
```

**注意：** 积分/token 消耗信息存储在 `UpdateArtifactDataPayload.usage` 字段中。元数据如 `duration`、`createdAt`、`status`、`isExpanded` 等不在数据结构中，由前端自行管理。

### 2. 画布组件数据结构 (`CreativeBriefContent`)

位置：`src/types/index.ts`

```typescript
export interface CreativeBriefContent extends BaseComponentContent {
  // 基本信息（兼容 Agent 数据）
  briefId?: string;
  title?: string;
  description?: string;

  // 核心内容（画布组件主要使用）
  chinese: string;      // 中文口播词（兼容旧版本）
  english: string;      // 英文故事概要（兼容旧版本）
  points?: number;      // 积分消耗（兼容旧版本）

  // 完整数据（新版本）
  storySummary?: string;
  voiceoverScript?: string;  // 口播词（可以包含换行符）
}
```

---

## 📦 Mock 数据示例

位置：`src/mocks/creativeBriefMock.ts`

```typescript
export const mockCreativeBriefData: CreativeBriefData = {
  briefId: 'HM-CB-001',
  title: '荒漠求生主题简报',
  description: '请查看',

  storySummary: 'It was a bright and sunny morning when the woman was signing for a package. To her surprise, she opened it to find a robot vacuum cleaner.',

  voiceoverScript:
    'This isn't just sweetness. It's ease. Not just flavor, but a feeling.\n\n' +
    '"No talking. Just drink. Happiness doesn't need build-up—one sip and boom—there it is."\n\n' +
    // ... 更多段落（用 \n\n 分隔）
};
```

**UpdateArtifactDataPayload 示例：**
```typescript
export const mockUpdateArtifactPayload = {
  artifactId: 'artifact-cb-001',
  type: 'CreativeBrief' as ArtifactType,
  usage: 20,  // 积分消耗在这里
  data: mockCreativeBriefData
};
```

---

## 🔄 数据转换

位置：`src/utils/creativeBriefConverter.ts`

### Agent → 画布

```typescript
import { convertAgentToCanvasData } from '@/utils/creativeBriefConverter';

const canvasData = convertAgentToCanvasData(agentData);
// 现在可以在画布上创建组件
```

### 画布 → Agent

```typescript
import { convertCanvasToAgentData } from '@/utils/creativeBriefConverter';

const agentData = convertCanvasToAgentData(canvasComponentContent);
// 现在可以发送给 Agent
```

---

## 🎨 UI 场景

### 场景 1: Agent Panel 卡片

**数据字段使用：**
- `title` - 卡片标题
- `briefId` - 简报编号
- `description` - 简要描述
- `storySummary` - 故事概要预览
- 积分消耗从 `UpdateArtifactDataPayload.usage` 获取

**示例：**
```tsx
<div className="brief-card">
  <div className="brief-header">
    <h3>{data.title}</h3>
    <span>{data.briefId}</span>
  </div>
  <p>{data.description}</p>
  <span className="cost">{artifactPayload.usage} 积分</span>
</div>
```

### 场景 2: 画布组件（收缩状态）

**数据字段使用：**
- `storySummary` - 显示故事概要

**示例：**
```tsx
<div className="creative-brief-component">
  <div className="story-summary">
    <label>Story Summary</label>
    <p>{data.storySummary}</p>
  </div>
  <button onClick={toggleExpand}>展开</button>
</div>
```

### 场景 3: 画布组件（展开状态）

**数据字段使用：**
- `storySummary` - 故事概要
- `voiceoverScript` - 完整口播词（可编辑）
- 展开/收缩状态由组件内部 state 管理

**示例：**
```tsx
<div className="creative-brief-component expanded">
  <div className="story-summary">
    <label>Story Summary</label>
    <p contentEditable>{data.storySummary}</p>
  </div>

  <div className="voiceover-script">
    <label>口播词</label>
    <div contentEditable className="voiceover-text" style={{ whiteSpace: 'pre-wrap' }}>
      {data.voiceoverScript}
    </div>
  </div>

  <button onClick={toggleExpand}>收起</button>
</div>
```

---

## 🔌 集成示例

### 1. 从 Agent 创建画布组件

```typescript
import { useCanvasStore } from '@/store/canvasStore';
import { convertAgentToCanvasData } from '@/utils/creativeBriefConverter';

// 接收 Agent 的 artifact 数据
const handleArtifactUpdate = (payload: UpdateArtifactDataPayload) => {
  const agentData = payload.data as CreativeBriefData;

  // 转换为画布数据
  const canvasContent = convertAgentToCanvasData(agentData);

  // 创建画布组件
  const componentId = addComponentFromAI(
    'CreativeBrief',
    canvasContent,
    undefined,
    undefined,
    payload.artifactId  // 使用 artifactId 作为 agentNodeId
  );

  console.log('创建了组件:', componentId);
};
```

### 2. 点击 Agent 卡片定位画布组件

```typescript
import { useCanvasStore } from '@/store/canvasStore';

const ArtifactCard: React.FC<{ data: CreativeBriefData }> = ({ data }) => {
  const { locateComponentByAgentId } = useCanvasStore();

  const handleClick = () => {
    // 使用 briefId 或 artifactId 定位
    locateComponentByAgentId(data.briefId);
  };

  return (
    <div
      className="artifact-card cursor-pointer"
      onClick={handleClick}
      title="点击定位到画布"
    >
      {/* 卡片内容 */}
    </div>
  );
};
```

### 3. 画布组件编辑并同步

```typescript
const CreativeBriefComponent: React.FC<{ component: Component }> = ({ component }) => {
  const { updateComponent } = useCanvasStore();
  const content = component.content as CreativeBriefContent;

  const handleEdit = (field: keyof CreativeBriefContent, value: any) => {
    updateComponent(component.id, {
      content: {
        ...content,
        [field]: value,
      },
    });
  };

  return (
    // 组件 UI
  );
};
```

---

## ✅ 验证

使用验证工具确保数据完整性：

```typescript
import { validateCreativeBriefData } from '@/utils/creativeBriefConverter';

const { valid, errors } = validateCreativeBriefData(data);

if (!valid) {
  console.error('数据验证失败:', errors);
  // 处理错误
}
```

---

## 📌 注意事项

1. **向后兼容**：保留了 `chinese` 和 `english` 字段，确保旧版本组件仍能工作
2. **数据同步**：使用 `agentNodeId` 关联 Agent 和画布组件
3. **元数据管理**：`duration`、`createdAt`、`status`、`isExpanded` 等元数据由前端组件自行管理，不在数据结构中
4. **可编辑性**：画布组件支持用户二次编辑所有内容字段

---

## 🔗 相关文件

- **类型定义**: `src/types/chat.ts`, `src/types/index.ts`
- **Mock 数据**: `src/mocks/creativeBriefMock.ts`
- **转换工具**: `src/utils/creativeBriefConverter.ts`
- **画布 Store**: `src/store/canvasStore.ts`
- **组件实现**: `src/components/CanvasComponent/CreativeBriefComponent.tsx`
- **Agent 展示**: `src/components/AIAgent/ArtifactContent.tsx`
