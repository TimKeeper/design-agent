import { useMemo } from 'react';
import { UnifiedMessage } from '../../../types/chat';

/**
 * 消息处理状态 Hook
 * 负责判断消息处理状态和获取聊天标题
 */
export const useMessageProcessing = (
  unifiedMessages: UnifiedMessage[],
  wsState: { connected: boolean; error: string | null }
) => {
  /**
   * 判断消息处理状态：检查最新的 session 是否收到 system.turn.end
   */
  const isProcessing = useMemo((): boolean => {
    // 如果 WebSocket 未连接或出错，认为不在处理中
    if (!wsState.connected || wsState.error) {
      return false;
    }

    // 查找最新的 session
    // 从后往前查找最后一个 system.turn.start 和 system.turn.end
    let lastTurnStartIndex = -1;
    let lastTurnEndIndex = -1;

    for (let i = unifiedMessages.length - 1; i >= 0; i--) {
      const msg = unifiedMessages[i];
      if (msg.event === 'system.turn.end' && lastTurnEndIndex === -1) {
        lastTurnEndIndex = i;
      }
      if (msg.event === 'system.turn.start' && lastTurnStartIndex === -1) {
        lastTurnStartIndex = i;
        break; // 找到最新的 turn.start 后停止
      }
    }

    // 如果有 turn.start 但没有对应的 turn.end，说明正在处理中
    if (lastTurnStartIndex !== -1) {
      // 如果 turn.end 在 turn.start 之前或不存在，说明正在处理中
      if (lastTurnEndIndex === -1 || lastTurnEndIndex < lastTurnStartIndex) {
        return true;
      }
    }

    return false;
  }, [unifiedMessages, wsState]);

  /**
   * 获取聊天标题：第一条用户消息的文本
   */
  const chatTitle = useMemo((): string => {
    // 查找第一条用户消息
    const firstUserMessage = unifiedMessages.find(
      (msg) => msg.source === 'client' && msg.event === 'user.message.send'
    );

    if (firstUserMessage) {
      const payload = firstUserMessage.payload as { content?: { text?: string } };
      const text = payload.content?.text || '';
      // 如果文本过长，截取前50个字符并添加省略号
      return text.length > 50 ? text.substring(0, 50) + '...' : text;
    }

    // 如果没有用户消息，显示"新对话"
    return '新对话';
  }, [unifiedMessages]);

  return {
    isProcessing,
    chatTitle,
  };
};
