# Drag Canvas Editor

一个支持无限缩放、AI 驱动的画布编辑器，用于创建和管理视频脚本和分镜脚本。

## 核心功能

1. **无限缩放容器**：基于 `react-zoom-pan-pinch` 实现，支持平移、缩放、无限画布
2. **功能组件**：支持口播词（VoiceoverScript）和分镜脚本（StoryBoard）组件
3. **组件交互**：支持拖拽、调整大小、编辑内容
4. **AI Agent 集成**：与后端大模型交互，自动生成组件
5. **数据持久化**：自动保存到 localStorage，支持导入导出

## 技术栈

- **React 18** + **TypeScript**
- **Vite** - 构建工具
- **Zustand** - 状态管理
- **react-zoom-pan-pinch** - 无限缩放容器
- **Tailwind CSS** - 样式框架
- **Axios** - HTTP 客户端

## 安装和运行

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 预览构建结果
npm run preview
```

## 环境变量

创建 `.env` 文件：

```env
VITE_AI_API_URL=http://localhost:8000/api
```

## 项目结构

```
src/
├── components/
│   ├── Canvas/
│   │   └── InfiniteCanvas.tsx      # 无限缩放画布容器
│   ├── CanvasComponent/
│   │   ├── CanvasComponent.tsx      # 组件包装器（拖拽、调整大小）
│   │   ├── VoiceoverScriptComponent.tsx  # 口播词组件
│   │   ├── StoryBoardComponent.tsx  # 分镜脚本组件
│   │   └── EditableContent.css      # 编辑样式
│   └── AIAgent/
│       ├── AIAgentPanel.tsx         # AI 助手面板
│       └── AIAgentPanel.css
├── services/
│   └── aiAgent.ts                   # AI Agent 服务
├── store/
│   └── canvasStore.ts               # 画布状态管理
├── types/
│   └── index.ts                     # TypeScript 类型定义
├── App.tsx                          # 主应用组件
└── main.tsx                         # 入口文件
```

## 数据模型

```typescript
interface CanvasData {
  version: string;
  components: Component[];
  canvas: {
    zoom: number;
    pan: { x: number; y: number };
  };
}

interface Component {
  id: string;
  type: 'VoiceoverScript' | 'StoryBoard';
  position: { x: number; y: number };
  size: { width: number; height: number };
  content: ComponentContent;
  metadata?: {
    createdAt: string;
    updatedAt: string;
    aiGenerated?: boolean;
  };
}
```

## 使用说明

1. **添加组件**：通过右侧 AI 助手面板输入提示词，选择组件类型（口播词/分镜脚本），点击发送生成
2. **拖拽组件**：点击组件标题栏并拖动
3. **调整大小**：拖动组件右下角的手柄
4. **编辑内容**：点击组件内的文本区域直接编辑
5. **缩放画布**：使用底部左侧的缩放控制按钮，或使用鼠标滚轮
6. **平移画布**：按住鼠标左键拖动空白区域

## 开发说明

### AI Agent 集成

在 `src/services/aiAgent.ts` 中配置后端 API 地址。AI 服务应返回以下格式：

```json
{
  "type": "VoiceoverScript",
  "content": {
    "chinese": "...",
    "english": "..."
  },
  "position": { "x": 100, "y": 100 },
  "size": { "width": 400, "height": 300 }
}
```

### 扩展新组件类型

1. 在 `src/types/index.ts` 中添加新类型
2. 创建组件文件（如 `src/components/CanvasComponent/NewComponent.tsx`）
3. 在 `CanvasComponent.tsx` 中添加渲染逻辑

## 许可证

MIT

