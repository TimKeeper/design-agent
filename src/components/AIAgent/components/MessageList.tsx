import React, { useRef, useEffect } from 'react';
import { RenderableMessage } from '../../../services/messageConverter';
import MessageSession from './MessageSession';

interface MessageListProps {
  renderableMessages: RenderableMessage[];
  processing: boolean;
}

/**
 * 消息列表组件
 * 将消息转换为会话并渲染
 */
const MessageList: React.FC<MessageListProps> = ({ renderableMessages, processing }) => {
  const chatEndRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [renderableMessages]);

  // 使用 system.turn.start 和 system.turn.end 来标记 session
  const sessions: Array<{
    userMessage: RenderableMessage | null;
    agentMessages: RenderableMessage[];
    isCompleted: boolean;
    isActive: boolean;
  }> = [];
  let currentSession: {
    userMessage: RenderableMessage | null;
    agentMessages: RenderableMessage[];
    isCompleted: boolean;
    isActive: boolean;
  } | null = null;

  renderableMessages.forEach((message) => {
    // 会话开始事件
    if (message.event === 'system.turn.start') {
      // 如果有未完成的 session，先保存
      if (currentSession) {
        sessions.push(currentSession);
      }
      // 开始新的 session
      currentSession = {
        userMessage: null,
        agentMessages: [],
        isCompleted: false,
        isActive: true,
      };
      return;
    }

    // 会话结束事件
    if (message.event === 'system.turn.end') {
      if (currentSession) {
        currentSession.isCompleted = true;
        currentSession.isActive = false;
        sessions.push(currentSession);
        currentSession = null;
      }
      return;
    }

    // 用户消息
    if (message.source === 'client' && message.renderType === 'user') {
      // 如果没有当前 session，创建一个（兼容旧数据）
      if (!currentSession) {
        currentSession = {
          userMessage: message,
          agentMessages: [],
          isCompleted: false,
          isActive: true,
        };
      } else {
        currentSession.userMessage = message;
      }
      return;
    }

    // Agent 消息
    if (message.source === 'server' && message.renderType !== 'system') {
      // 如果没有当前 session，创建一个（兼容旧数据）
      if (!currentSession) {
        currentSession = {
          userMessage: null,
          agentMessages: [],
          isCompleted: false,
          isActive: true,
        };
      }
      currentSession.agentMessages.push(message);
      return;
    }
  });

  // 添加最后一个 session（如果存在且未完成）
  if (currentSession) {
    sessions.push(currentSession);
  }

  return (
    <>
      <div className="flex-1"></div>
      <div className="agent-chat-messages-wrapper">
        {sessions.map((session, sessionIndex) => {
          const sessionId = session.userMessage?.id || `session-${sessionIndex}`;
          const firstAgentMessage = session.agentMessages[0];
          const sessionDate = firstAgentMessage
            ? new Date(firstAgentMessage.timestamp)
            : session.userMessage
            ? new Date(session.userMessage.timestamp)
            : new Date();
          const prevSession = sessionIndex > 0 ? sessions[sessionIndex - 1] : null;
          const prevSessionDate = prevSession && prevSession.agentMessages[0]
            ? new Date(prevSession.agentMessages[0].timestamp)
            : null;
          const showDate = !prevSessionDate ||
            sessionDate.toDateString() !== prevSessionDate.toDateString();

          return (
            <MessageSession
              key={sessionId}
              sessionId={sessionId}
              userMessage={session.userMessage}
              agentMessages={session.agentMessages}
              isCompleted={session.isCompleted}
              isActive={session.isActive}
              processing={processing}
              showDate={showDate}
              sessionDate={sessionDate}
            />
          );
        })}
        <div ref={chatEndRef} />
      </div>
    </>
  );
};

export default MessageList;
