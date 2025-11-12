import { UnifiedMessage, UserMessageSendPayload, UserCommandExecutePlayload } from '../types/chat';
import i18n from '../i18n/config';

class ChatMessageService {
  generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * 创建用户消息
   */
  createUserMessage(
    text: string,
    chatId: string,
    projectId: string,
    imageList?: string[],
    videoList?: string[],
    documentList?: string[]
  ): UnifiedMessage {
    const payload: UserMessageSendPayload = {
      content: {
        text,
        imageList,
        videoList,
        documentList,
      },
    };

    return {
      id: this.generateUUID(),
      timestamp: Date.now(),
      metadata: {
        chatId,
        projectId,
        branchId: null,
        actionId: null,
        stepId: null,
        version: 1,
        language: i18n.language,
      },
      source: 'client',
      event: 'user.message.send',
      payload,
    };
  }

  /**
   * 创建用户命令执行消息
   */
  createUserCommandMessage(
    command: 'cancel' | 'retry' | 'stop',
    chatId: string,
    projectId: string,
    params?: Record<string, unknown>
  ): UnifiedMessage {
    const payload: UserCommandExecutePlayload = {
      command,
      params,
    };

    return {
      id: this.generateUUID(),
      timestamp: Date.now(),
      metadata: {
        chatId,
        projectId,
        branchId: null,
        actionId: null,
        stepId: null,
        version: 1,
        language: i18n.language,
      },
      source: 'client',
      event: 'user.command.execute',
      payload,
    };
  }

  /**
   * 从消息中提取聊天标题（使用第一条用户消息的文本，截取前50个字符）
   */
  extractChatTitle(messages: UnifiedMessage[]): string {
    const firstUserMessage = messages.find(
      (msg) => msg.source === 'client' && msg.event === 'user.message.send'
    );

    if (firstUserMessage) {
      const payload = firstUserMessage.payload as UserMessageSendPayload;
      const text = payload.content?.text || '';
      return text.length > 50 ? text.substring(0, 50) + '...' : text;
    }

    return '新对话';
  }
}

export const chatMessageService = new ChatMessageService();

