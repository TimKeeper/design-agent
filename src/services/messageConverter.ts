import { UnifiedMessage, DisplayContentAppendTextPayload, DisplayContentAppendArtifactPayload, UpdateArtifactDataPayload, DisplayPlanCreatePayload, CreativeBriefData, StoryBoardData, StoryBoardVideoData } from '../types/chat';

// 扩展 UnifiedMessage，添加渲染类型
export interface RenderableMessage extends UnifiedMessage {
  renderType: 'user' | 'text' | 'plan' | 'artifact' | 'system';
  content?: {
    // 文本内容
    contentId?: string;
    text?: string;
    streamState?: 'streaming' | 'completed';

    // 计划内容
    jobId?: string;
    planTitle?: string;
    steps?: Array<{
      stepId: string;
      title: string;
      status: 'pending' | 'running' | 'completed' | 'failed';
    }>;

    // Artifact 内容
    artifactId?: string;
    artifactType?: string;
    artifactTitle?: string;
    artifactData?: CreativeBriefData | StoryBoardData | StoryBoardVideoData | Record<string, unknown> | null;
    artifactUsage?: number; // 添加 usage 字段
  };
}

/**
 * 将 UnifiedMessage 转换为可渲染的消息格式
 */
export function convertToRenderableMessage(message: UnifiedMessage): RenderableMessage {
  const { source, event, payload } = message;
  
  // 用户消息
  if (source === 'client' && event === 'user.message.send') {
    const userPayload = payload as { content?: { text?: string } };
    return {
      ...message,
      renderType: 'user',
      content: {
        text: userPayload.content?.text || '',
      },
    };
  }
  
  // 服务器消息
  if (source === 'server') {
    // 文本内容
    if (event === 'display.content.append') {
      const appendPayload = payload as DisplayContentAppendTextPayload | DisplayContentAppendArtifactPayload;

      // 文本类型
      if ('content' in appendPayload && appendPayload.content.type === 'text') {
        const textPayload = appendPayload as DisplayContentAppendTextPayload;
        return {
          ...message,
          renderType: 'text',
          content: {
            contentId: textPayload.content.contentId,
            text: textPayload.content.text || '',
            streamState: textPayload.streamState || 'completed',
          },
        };
      }

      // Artifact 占位符
      if ('content' in appendPayload && appendPayload.content.type === 'artifact') {
        const artifactPayload = appendPayload as DisplayContentAppendArtifactPayload;
        return {
          ...message,
          renderType: 'artifact',
          content: {
            artifactId: artifactPayload.content.contentId,
            artifactType: artifactPayload.content.artifactType,
            artifactTitle: artifactPayload.content.title,
            artifactData: null, // 初始为 null，等待 update.artifact.data 更新
          },
        };
      }
    }
    
    // 计划创建
    if (event === 'display.plan.create') {
      const planPayload = payload as DisplayPlanCreatePayload;

      return {
        ...message,
        renderType: 'plan',
        content: {
          jobId: planPayload.jobId || message.metadata.branchId || '',
          planTitle: planPayload.title || '制定计划',
          steps: planPayload.steps || [],
        },
      };
    }
    
    // Artifact 数据更新
    if (event === 'update.artifact.data') {
      const artifactPayload = payload as UpdateArtifactDataPayload;

      return {
        ...message,
        renderType: 'artifact',
        content: {
          artifactId: artifactPayload.content.contentId,
          artifactType: artifactPayload.content.artifactType,
          artifactData: artifactPayload.content.data || null,
          artifactUsage: artifactPayload.content.usage,
        },
      };
    }
    
    // 步骤状态更新（用于更新 plan 中的步骤状态）
    if (event === 'update.step.status') {
      // 这个事件不直接渲染，而是用于更新 plan 中的步骤状态
      return {
        ...message,
        renderType: 'system',
      };
    }
    
    // 会话开始事件
    if (event === 'system.turn.start') {
      return {
        ...message,
        renderType: 'system',
      };
    }
    
    // 会话结束事件
    if (event === 'system.turn.end') {
      return {
        ...message,
        renderType: 'system',
      };
    }
  }
  
  // 默认系统消息
  return {
    ...message,
    renderType: 'system',
  };
}

/**
 * 合并消息列表，处理 artifact 数据更新和步骤状态更新
 */
export function mergeMessages(messages: UnifiedMessage[]): RenderableMessage[] {
  const renderableMessages: RenderableMessage[] = [];
  const artifactMap = new Map<string, RenderableMessage>(); // artifactId -> artifact message
  const planMap = new Map<string, RenderableMessage>(); // jobId -> plan message

  for (const msg of messages) {
    const renderable = convertToRenderableMessage(msg);

    // 处理 artifact 相关消息
    if (renderable.renderType === 'artifact' && renderable.content?.artifactId) {
      const artifactId = renderable.content.artifactId;
      const existing = artifactMap.get(artifactId);

      // 如果当前消息有数据（来自 update.artifact.data）
      if (renderable.content.artifactData) {
        if (existing) {
          // 更新现有 artifact 占位符的数据
          const updatedArtifact = {
            ...existing,
            content: {
              ...existing.content,
              artifactData: renderable.content.artifactData,
              artifactUsage: renderable.content.artifactUsage,
            },
          };
          artifactMap.set(artifactId, updatedArtifact);

          // 找到并替换 renderableMessages 中的对应消息
          const index = renderableMessages.findIndex(
            (msg) => msg.renderType === 'artifact' && msg.content?.artifactId === artifactId
          );
          if (index !== -1) {
            renderableMessages[index] = updatedArtifact;
          }
          continue; // 不添加 update.artifact.data 消息本身
        } else {
          // 没有占位符但有数据（异常情况），直接显示数据
          artifactMap.set(artifactId, renderable);
          renderableMessages.push(renderable);
          continue;
        }
      } else {
        // 当前消息没有数据（来自 display.content.append）
        if (!existing) {
          // 新的 artifact 占位符
          artifactMap.set(artifactId, renderable);
          renderableMessages.push(renderable);
          continue;
        }
        // 如果已存在，忽略重复的占位符
        continue;
      }
    }

    // 处理步骤状态更新（更新 plan 中的步骤）
    if (msg.event === 'update.step.status' && msg.source === 'server') {
      const stepPayload = msg.payload as {
        stepId?: string;
        status?: 'pending' | 'running' | 'completed' | 'failed';
      };
      
      if (stepPayload.stepId && msg.metadata.branchId) {
        const jobId = msg.metadata.branchId;
        const plan = planMap.get(jobId);
        
        if (plan && plan.content?.steps) {
          const step = plan.content.steps.find(s => s.stepId === stepPayload.stepId);
          if (step && stepPayload.status) {
            step.status = stepPayload.status;
          }
        }
      }
      continue; // 不添加步骤更新消息，只更新 plan
    }
    
    // 处理 plan 创建
    if (renderable.renderType === 'plan' && renderable.content?.jobId) {
      planMap.set(renderable.content.jobId, renderable);
    }
    
    // system.turn.start 和 system.turn.end 需要保留，用于判断会话状态
    // 其他系统消息不显示（除了错误消息）
    if (renderable.renderType !== 'system' || 
        msg.event === 'control.system.error' ||
        msg.event === 'system.turn.start' ||
        msg.event === 'system.turn.end') {
      renderableMessages.push(renderable);
    }
  }
  
  return renderableMessages;
}

