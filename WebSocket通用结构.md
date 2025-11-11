### 通用结构

```json
{
  "timestamp": "string",
  "metadata": {
    "chatId": "uuid",
    "projectId": "uuid",
    "branchId": "uuid",
    "actionId": "uuid",
    "stepId": "uuid",
    "threadId": "uuid",
    "version": 1,
    "language": "en-US",
  },
  "source": "server | client",
  "event": "string",
  "payload": {}
}
```

字段说明:

- `timestamp`: 消息时间戳
- `metadata`: 元信息
- `source`: 消息来源
- `event`: 事件
- `payload`: 消息数据

### 事件 payload 结构

#### user 事件

1. `user.message.send` 用户发送消息

```json
{
  "content": {
    "text": "hello",
    "imageList": [
      "https://example.com/image1.jpg",
      "https://example.com/image2.jpg"
    ],
    "videoList": ["https://example.com/video1.mp4"],
    "documentList": ["https://example.com/doc1.pdf"]
  }
}
```

字段说明:

- `content`: 消息内容

  - `text`: 文本消息
  - `imageList`: 图片 url 列表
  - `videoList`: 视频 url 列表
  - `documentList`: 文档 url 列表

2. `user.interrupt.respond` HITL(human-in-the-loop)响应

```json
{
  "interruptId": "uuid",
  "content": {
    "text": "Please regenerate the image",
    "imageList": [
      "https://example.com/image1.jpg",
      "https://example.com/image2.jpg"
    ],
    "videoList": ["https://example.com/video1.mp4"],
    "documentList": ["https://example.com/doc1.pdf"]
  }
}
```

字段说明:

- `interruptId`: 中断 id
- `content`: 用户回复内容

3. `user.command.execute` 用户执行命令

```json
{
  "command": "string",
  "params": {}
}
```

字段说明:

- `command`: 命令名
- `params`: 命令参数

4. `update.artifact.data`

```json
{
  "artifactId": "uuid",
  "type": "product_analysis_report",
  "data": {}
}
```

字段说明:

- `artifactId`: 组件 id
- `type`: 组件类型
- `data`: 具体数据

### server 事件

1. `display.content.append`

```json
{
  "content": {
    "type": "text | artifact",
    // type为 text 时作为文本块 id,type 为 artifact 时作为artifactId
    "contentId": "uuid",
    "stopReason": "end_turn | tool_use | error",
    "text": "token",
    "reasoning": {
      "text": "token",
      "stopReason": "string",
      "reference": [
        {
          "artifactId": "uuid",
          "text": "string"
        },
        {
          "artifactId": "uuid",
          "text": "string"
        }
      ]
    },
    "usage": 114
  }
}
```

字段说明:

- `content`: 内容

  - `contentId`: type 为 text 时作为文本块 id,type 为 artifact 时作为 artifactId
  - `type`: content 类型,追加文本或创建组件
  - `stopReason`: 停止原因
  - `text`(option): type 为 text 时存在,流式响应的 token
  - `reasoning`(option): type 为 text 时存在,思考过程
    - `text`: 流式响应的 token
    - `stopReason`: 停止原因
    - `reference`: 关联的组件

      - `artifactId`: 组件 id
      - `text`: 说明文本
  - `usage`: token数

2. `display.plan.create` 创建任务计划

```json
{
  "jobId": "uuid",
  "title": "string",
  "steps": [
    {
      "stepId": "step-01",
      "title": "产品分析",
      "status": "pending"
    },
    {
      "stepId": "step-02",
      "title": "竞品分析",
      "status": "pending"
    }
  ]
}
```

字段说明:

- `jobId`: 任务 id
- `title`: 任务标题
- `steps`: 任务步骤列表

  - `stepId`: 步骤 id
  - `title`: 步骤标题
  - `status`: 步骤状态

3. `update.plan.status` 更新任务状态

```json
{
  "jobId": "uuid",
  "status": "pending | running | completed | failed",
  "steps": [
    {
      "stepId": "uuid",
      "status": "pending | running | completed | failed"
    }
  ]
}
```

字段说明:

- `jobId`: 任务 id
- `status`: 任务状态
- `steps`: 步骤状态更新列表

  - `stepId`: 步骤 id
  - `status`: 步骤状态

4. `update.artifact.data` 更新产物数据

```json
{
  "artifactId": "art-001",
  "type": "product_analysis_report",
  "usage": 114,
  "data": {}
}
```

字段说明:

* `artifactId`: 组件 id
* `type`: 组件类型
* `usage`: token 数
* `data`: 组件数据

5. `control.interrupt.request` 请求用户交互

```json
{
  "interruptId": "uuid",
  "targetId": "uuid",
  "type": "confirm | choice | input",
  "message": {
    "text": "string",
    "imageList": [
      "https://example.com/image1.jpg",
      "https://example.com/image2.jpg"
    ]
  },
  "options": [
    {
      "label": "确认并生成视频",
      "value": "approve"
    },
    {
      "label": "我需要修改",
      "value": "revise"
    }
  ]
}
```

字段说明:

- `interruptId`: 中断 id
- `targetId`: 目标对象 id
- `type`: 交互类型
- `message`: 提示消息

  - `text`: 提示文本
  - `imageList`: 相关图片 url 列表

- `options`（option）: 选项列表
  - `label`: 选项显示文本
  - `value`: 选项值

6. `control.system.error` 通知系统错误

```json
{
  "targetId": "uuid",
  "errCode": 1,
  "errMsg": "string",
  "isFatal": false
}
```

字段说明:

- `targetId`: 目标对象 id
- `errCode`: 错误代码
- `errMsg`: 错误消息
- `isFatal`: 是否致命错误

7. `control.session.end` 通知会话结束

```json
{
  "reason": "string",
  "message": "string"
}
```

字段说明:

- `reason`: 结束原因
- `message`: 结束消息

8. `system.turn.start` 服务端处理轮次开始

9. `system.turn.end` 服务端处理轮次结束