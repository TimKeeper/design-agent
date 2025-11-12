import React from 'react';
import { useTranslation } from 'react-i18next';
import { RenderableMessage } from '../../../services/messageConverter';
import TextContent from '../TextContent';
import PlanContent from '../PlanContent';
import ArtifactContent from '../ArtifactContent';

interface MessageSessionProps {
  sessionId: string;
  userMessage: RenderableMessage | null;
  agentMessages: RenderableMessage[];
  isCompleted: boolean;
  isActive: boolean;
  processing: boolean;
  showDate: boolean;
  sessionDate: Date;
}

/**
 * 消息会话组件
 * 渲染单个会话的用户消息和 Agent 响应
 */
const MessageSession: React.FC<MessageSessionProps> = ({
  sessionId,
  userMessage,
  agentMessages,
  isCompleted,
  isActive,
  processing,
  showDate,
  sessionDate,
}) => {
  const { t } = useTranslation();

  return (
    <div key={sessionId} className="relative flex flex-col gap-8" data-testid={`chat-session-${sessionId}`}>
      {/* 用户消息 */}
      {userMessage && (
        <div className="agent-chat-user-input flex flex-col gap-3" data-testid="user-message">
          <div className="flex w-full items-start justify-end gap-1 pl-6">
            <div className="agent-chat-user-input-text-container overflow-hidden">
              <div
                data-testid="user-message-text"
                className="rounded-lg bg-[rgba(241,241,243,0.75)] px-4 py-3 cursor-text select-text font-inter whitespace-pre-wrap break-words text-[14px] font-medium leading-[160%] text-[#242423]"
              >
                {userMessage.content?.text || ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agent 消息组 */}
      {agentMessages.length > 0 && (
        <div className="flex flex-col gap-2">
          {/* 日期分隔符 */}
          {showDate && (
            <div className="flex items-center justify-between gap-1 pr-14">
              <span className="font-[Poppins] text-[11px] font-normal leading-[160%] text-[#A4A9B2]">
                {sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          )}

          {/* Agent 消息列表 */}
          <div className="flex flex-col gap-6 pr-6">
            {agentMessages.map((message) => {
              return (
                <div
                  key={message.id || `msg-${Math.random()}`}
                  data-testid={`agent-message-${message.id}`}
                  className={`agent-chat-message empty:hidden ${message.renderType}`}
                >
                  {/* 文本消息 */}
                  {message.renderType === 'text' && (
                    <div data-testid="agent-message-text">
                      <TextContent
                        contentId={message.content?.contentId}
                        text={message.content?.text || ''}
                        streamState={message.content?.streamState || 'completed'}
                      />
                    </div>
                  )}

                  {/* 计划消息 */}
                  {message.renderType === 'plan' && message.content?.steps && (
                    <div data-testid="agent-message-plan">
                      <PlanContent
                        jobId={message.content.jobId || ''}
                        title={message.content.planTitle || '制定计划'}
                        steps={message.content.steps}
                      />
                    </div>
                  )}

                  {/* Artifact 消息 - 渲染为特殊节点 */}
                  {message.renderType === 'artifact' && (
                    <div
                      data-testid="agent-message-artifact"
                      className="artifact-special-node"
                    >
                      <ArtifactContent
                        artifactId={message.content?.artifactId || ''}
                        type={message.content?.artifactType}
                        title={message.content?.artifactTitle}
                        data={message.content?.artifactData || null}
                        usage={message.content?.artifactUsage}
                        isLoading={!message.content?.artifactData}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agent 任务完成标记 */}
      {agentMessages.length > 0 && isCompleted && (
        <div className="agent-chat-completed flex h-11 w-fit items-center" data-testid="agent-task-completed">
          <div
            title=""
            role="button"
            aria-label="animation"
            tabIndex={0}
            style={{
              width: '30px',
              height: '30px',
              overflow: 'hidden',
              margin: '0px 0px 0px -6px',
              outline: 'none',
              pointerEvents: 'none',
            }}
          >
            {/* 简化的完成图标 */}
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
              <circle cx="15" cy="15" r="13" fill="#22c55e" opacity="0.2"/>
              <circle cx="15" cy="15" r="10" fill="#22c55e"/>
              <path d="M10 15l3 3 7-7" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="font-[Poppins] text-sm font-medium text-[#2F3640]">{t('aiAgent.taskCompleted')}</span>
        </div>
      )}

      {/* Agent 任务进行中标记 */}
      {agentMessages.length > 0 && isActive && !isCompleted && processing && (
        <div className="agent-chat-processing flex h-11 w-fit items-center" data-testid="agent-task-processing">
          <div
            title=""
            role="button"
            aria-label="animation"
            tabIndex={0}
            style={{
              width: '30px',
              height: '30px',
              overflow: 'hidden',
              margin: '0px 0px 0px -6px',
              outline: 'none',
              pointerEvents: 'none',
            }}
          >
            {/* 加载动画图标 */}
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
              <circle cx="15" cy="15" r="13" fill="#3b82f6" opacity="0.2"/>
              <circle cx="15" cy="15" r="10" fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="20" strokeDashoffset="10">
                <animate attributeName="stroke-dashoffset" values="20;0;20" dur="1.5s" repeatCount="indefinite"/>
              </circle>
            </svg>
          </div>
          <span className="font-[Poppins] text-sm font-medium text-[#2F3640]">{t('aiAgent.taskProcessing')}</span>
        </div>
      )}
    </div>
  );
};

export default MessageSession;
