import React, { useRef, useState } from 'react';
import { Popover } from 'antd';
import { useTranslation } from 'react-i18next';
import ChatHistoryPopup from '../ChatHistoryPopup';

interface ChatHeaderProps {
  currentChatId: string | null;
  chatTitle: string;
  isNewChatDisabled: boolean;
  onNewChat: () => void;
  onClose: () => void;
}

/**
 * 聊天头部组件
 * 包含聊天标题、新聊天按钮、历史按钮和折叠按钮
 */
const ChatHeader: React.FC<ChatHeaderProps> = ({
  currentChatId,
  chatTitle,
  isNewChatDisabled,
  onNewChat,
  onClose,
}) => {
  const { t } = useTranslation();
  const [isHistoryPopupOpen, setIsHistoryPopupOpen] = useState(false);
  const historyButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div id="agent-chat-title" className="agent-chat-title">
      <div className="agent-chat-title-content">
        {currentChatId && (
          <div className="agent-chat-title-text">
            <p title={chatTitle}>{chatTitle}</p>
          </div>
        )}
      </div>
      <div id="agent-chat-header-menus" className="agent-chat-header-menus">
        {/* 新聊天按钮 */}
        <button
          className="agent-header-btn"
          title={t('aiAgent.newChat')}
          onClick={onNewChat}
          disabled={isNewChatDisabled}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
            <path fill="#000" d="M11.652 1c6.076 0 11 4.925 11 11s-4.925 11-11 11a10.95 10.95 0 0 1-5.302-1.362l-4.096.984a1 1 0 0 1-1.206-1.206l.981-4.087A10.95 10.95 0 0 1 .652 12c0-6.075 4.925-11 11-11m0 1.8a9.2 9.2 0 0 0-8.048 13.656l.34.612-.841 3.498 3.504-.841.612.336A9.2 9.2 0 1 0 11.653 2.8m.496 4.2c.22 0 .4.18.4.4v3.7h3.704c.22 0 .4.18.4.4v1a.4.4 0 0 1-.4.4h-3.704v3.7a.4.4 0 0 1-.4.4h-1a.4.4 0 0 1-.4-.4v-3.7H7.052a.4.4 0 0 1-.4-.4v-1c0-.22.179-.4.4-.4h3.694V7.4c0-.22.18-.4.4-.4z"/>
          </svg>
        </button>

        {/* 历史按钮 */}
        <Popover
          content={
            <ChatHistoryPopup
              isOpen={isHistoryPopupOpen}
              onClose={() => setIsHistoryPopupOpen(false)}
            />
          }
          open={isHistoryPopupOpen}
          onOpenChange={(open: boolean) => setIsHistoryPopupOpen(open)}
          trigger="click"
          placement="bottomRight"
          overlayClassName="chat-history-popover"
          getPopupContainer={() => historyButtonRef.current?.parentElement || document.body}
        >
          <button
            ref={historyButtonRef}
            className="agent-header-btn"
            title={t('aiAgent.history')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
              <path fill="#000" d="M15.18 8a7.537 7.537 0 1 1 0 15.074A7.537 7.537 0 0 1 15.18 8m0 1.8a5.737 5.737 0 0 0 0 11.473 5.737 5.737 0 0 0 0-11.473m-9.185 6.595c.22 0 .4.18.4.4v1.201a.4.4 0 0 1-.4.4H.985a.4.4 0 0 1-.401-.4v-1.2c0-.221.18-.4.4-.4zM15.145 12c.221 0 .4.18.4.4v3.08l2.012 1.163a.4.4 0 0 1 .145.546l-.5.866a.4.4 0 0 1-.546.146l-2.912-1.681V12.4c0-.22.18-.4.4-.4zm-9.15-2.8c.22 0 .399.179.399.4v1.2a.4.4 0 0 1-.4.4H1.05a.4.4 0 0 1-.4-.4V9.6c0-.221.179-.4.4-.4zm16.322-7.197c.221 0 .4.18.4.4v1.2a.4.4 0 0 1-.4.4H1.05a.4.4 0 0 1-.4-.4v-1.2c0-.22.179-.4.4-.4z"/>
            </svg>
          </button>
        </Popover>

        {/* 折叠按钮 */}
        <button className="agent-header-btn" title={t('aiAgent.collapse')} onClick={onClose}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
            <path fill="#000" d="M11.036 12.117a.5.5 0 0 1 .5.5v8a.4.4 0 0 1-.4.4h-1a.4.4 0 0 1-.401-.4V15.3l-7.074 7.054a.4.4 0 0 1-.566 0l-.706-.708a.4.4 0 0 1 0-.566l7.183-7.162H3.036a.4.4 0 0 1-.4-.4v-1.002c0-.22.179-.4.4-.4zm9.787-10.472a.4.4 0 0 1 .565.001l.707.708a.4.4 0 0 1 0 .566l-7.109 7.083h5.538a.4.4 0 0 1 .4.4v1a.4.4 0 0 1-.4.401h-8a.5.5 0 0 1-.5-.5v-8c0-.222.179-.4.4-.4h1a.4.4 0 0 1 .4.4V8.62z"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default ChatHeader;
