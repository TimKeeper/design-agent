import { WebSocketServerMessage, ChatMessage, MessageContent, MessageContentObject, Artifact, Question } from '../types/chat';

// 存储每个消息的 content 对象状态
interface MessageContentState {
  content: MessageContentObject | null;
  isComplete: boolean;
}

class ChatMessageService {
  // 存储每个消息的 content 对象（新结构）
  private messageContentStates: Map<string, MessageContentState> = new Map();
  // 存储 artifacts 和 questions（从 eventData 中提取）
  private artifactStates: Map<string, { artifacts: Artifact[]; questions: Question[] }> = new Map();

  parseWebSocketMessage(data: string): WebSocketServerMessage {
    try {
      const parsed = JSON.parse(data);
      return parsed as WebSocketServerMessage;
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
      throw error;
    }
  }

  handleMessage(
    message: WebSocketServerMessage,
    currentMessageId: string | null,
    chatId: string
  ): {
    type: 'create' | 'update' | 'complete';
    message?: ChatMessage;
    delta?: string;
    blockIndex?: number;
  } {
    const { type, data: msgData } = message.data;

    if (!currentMessageId) {
      return { type: 'update' };
    }

    // 初始化状态
    if (!this.messageContentStates.has(currentMessageId)) {
      this.messageContentStates.set(currentMessageId, {
        content: null,
        isComplete: false,
      });
    }
    if (!this.artifactStates.has(currentMessageId)) {
      this.artifactStates.set(currentMessageId, { artifacts: [], questions: [] });
    }

    const contentState = this.messageContentStates.get(currentMessageId)!;
    const artifactState = this.artifactStates.get(currentMessageId)!;

    switch (type) {
      case 'create_chat_status':
        return { type: 'complete' };

      case 'content_block_start':
        // 处理 content_block_start：创建或更新 content 对象
        if (msgData.data?.content) {
          const content = msgData.data.content as MessageContentObject;
          const event = content.event;

          if (event === 'text') {
            // Text 事件：初始化空的 eventData
            contentState.content = {
              event: 'text',
              eventData: '',
            };
          } else if (event === 'makePlan') {
            // MakePlan 事件：一次性接收完整数据
            contentState.content = content;
            
            // 提取 execution_plan artifact
            if (content.eventData && typeof content.eventData === 'object') {
              const eventData = content.eventData as { steps?: Array<{ description: string; tool: string }> };
              if (eventData.steps) {
                artifactState.artifacts.push({
                  artifactType: 'execution_plan',
                  data: { steps: eventData.steps },
                });
              }
            }
          } else if (event === 'generateImage') {
            // GenerateImage 事件：一次性接收完整数据
            contentState.content = content;
            
            // 提取 image_info artifact
            if (content.eventData && typeof content.eventData === 'object') {
              const eventData = content.eventData as { imageUrl?: string; imageName?: string };
              if (eventData.imageUrl) {
                artifactState.artifacts.push({
                  artifactType: 'image_info',
                  data: {
                    image_url: eventData.imageUrl,
                    image_name: eventData.imageName,
                    ...eventData,
                  },
                });
              }
            }
          } else if (event === 'handoff') {
            // Handoff 事件：一次性接收完整数据（所有字段直接在 content 对象中）
            contentState.content = content;
          }
        }
        return { type: 'update' };

      case 'content_block_delta':
        // 仅用于 text 事件的流式传输
        if (msgData.data?.delta && contentState.content?.event === 'text') {
          const delta = msgData.data.delta as { event: 'text'; eventData: string };
          if (delta.event === 'text' && typeof delta.eventData === 'string') {
            // 追加文本到 eventData
            const currentEventData = typeof contentState.content.eventData === 'string' 
              ? contentState.content.eventData 
              : '';
            contentState.content.eventData = currentEventData + delta.eventData;
            
            return {
              type: 'update',
              delta: delta.eventData,
              blockIndex: 0,
            };
          }
        }
        return { type: 'update' };

      case 'content_block_stop':
        // 标记 content 完成
        if (contentState.content) {
          contentState.isComplete = true;
        }
        return { type: 'update' };

      case 'chat_end':
      case 'thread_end':
        // 清理状态
        contentState.isComplete = true;
        return { type: 'complete' };

      default:
        return { type: 'update' };
    }
  }

  buildClientMessage(
    event: 'start' | 'ack',
    chatId: string,
    projectId: string,
    data: {
      messages?: Array<{
        role: 'user';
        contents: Array<{
          type: 'text';
          text: string;
          text_source: 'input';
        }>;
      }>;
      msg_id?: string;
    }
  ): WebSocketClientMessage {
    const req_uuid = this.generateUUID();
    const send_timestamp = Date.now().toString();

    return {
      role: 'client',
      type: 'chat',
      send_timestamp,
      req_uuid,
      data: {
        version: 1,
        event,
        thread_id: chatId,
        project_id: projectId,
        messages: data.messages,
        msg_id: data.msg_id,
        tool_config: {
          include_tools: [],
        },
        thread_id_type: 0,
      },
    };
  }

  // 获取消息的 content 对象（新结构）
  getMessageContent(messageId: string): MessageContentObject | null {
    const contentState = this.messageContentStates.get(messageId);
    return contentState?.content || null;
  }

  // 检查消息是否完成
  isMessageComplete(messageId: string): boolean {
    const contentState = this.messageContentStates.get(messageId);
    return contentState?.isComplete || false;
  }

  getArtifacts(messageId: string): Artifact[] {
    const artifactState = this.artifactStates.get(messageId);
    return artifactState?.artifacts || [];
  }

  getQuestions(messageId: string): Question[] {
    const artifactState = this.artifactStates.get(messageId);
    return artifactState?.questions || [];
  }

  clearContentBlocks(messageId: string): void {
    this.messageContentStates.delete(messageId);
    this.artifactStates.delete(messageId);
  }

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

export const chatMessageService = new ChatMessageService();

