import React, { useEffect, useCallback, useRef } from 'react';
import { Popconfirm } from 'antd';
import { useTranslation } from 'react-i18next';
import { useChatStore } from '../../store/chatStore';
import { useCanvasStore } from '../../store/canvasStore';
import './ChatHistoryPopup.css';

interface ChatHistoryPopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const ChatHistoryPopup: React.FC<ChatHistoryPopupProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const { chats, currentChatId, switchChat, deleteChat, loadChatHistory, loadChatList } = useChatStore();
  const { currentProjectId } = useCanvasStore();
  const hasLoadedRef = useRef(false);

  const loadChats = useCallback(async () => {
    if (isOpen && currentProjectId && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      await loadChatList(currentProjectId, 1, 100);
    }
  }, [isOpen, currentProjectId, loadChatList]);

  useEffect(() => {
    if (isOpen) {
      hasLoadedRef.current = false;
      loadChats();
    } else {
      hasLoadedRef.current = false;
    }
  }, [isOpen, loadChats]);

  const handleChatClick = async (chatId: string) => {
    try {
      await switchChat(chatId);
      await loadChatHistory(chatId);
      onClose();
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const handleConfirmDelete = async (chatId: string) => {
    if (!currentProjectId) return;
    
    try {
      await deleteChat(chatId, currentProjectId);
      hasLoadedRef.current = false;
      await loadChatList(currentProjectId, 1, 100);
    } catch (error) {
      console.error('Failed to delete chat:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="flex chat-history-popup w-72 flex-col">
      <div className="inline-flex h-8 items-center justify-start self-stretch">
        <div className="Tittle text-Text-&amp;-Icon-offBlack flex-1 justify-start font-['Inter'] text-sm font-medium">{t('aiAgent.historyTitle')}</div>
      </div>

      <div className="flex max-h-[310px] flex-col gap-1 overflow-auto">
        {chats.map((chat) => (
          <div
            key={chat.id}
            className={`menu-item-${chat.id} flex h-10 items-center rounded-lg transition-colors cursor-pointer ${
              chat.id === currentChatId ? 'bg-grey-300 hover:bg-grey-300' : 'hover:bg-grey-200'
            } group p-2`}
            tabIndex={0}
            role="menuitem"
            onClick={() => handleChatClick(chat.id)}
          >
            <div className="inline-block min-w-3 max-w-[250px] whitespace-nowrap">
              <p className="text-neutral-g7 overflow-hidden text-ellipsis">
                {chat.lastMessagePreview || chat.title || t('aiAgent.newConversation')}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Popconfirm
                title={t('aiAgent.deleteConfirm')}
                description={t('aiAgent.deleteDescription')}
                onConfirm={() => handleConfirmDelete(chat.id)}
                okText={t('aiAgent.delete')}
                cancelText={t('projectList.modal.cancel')}
                okButtonProps={{ style: { background: '#2F3640', borderColor: '#2F3640' } }}
                placement="bottom"
                onCancel={(e) => e?.stopPropagation()}
              >
                <span
                  className="lovart-menu-popover"
                  onClick={(e) => e.stopPropagation()}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100"
                    data-testid={`agent-history-delete-${chat.id}`}
                  >
                    <path fill="#000" d="M13.649 1.1c.792 0 1.51.387 2.011.888.502.502.889 1.22.889 2.012v1.1h4.1a.9.9 0 0 1 .091 1.796l-.091.004h-1.163l-.939 13.143c-.014.776-.395 1.477-.887 1.969-.501.501-1.219.888-2.011.888h-8c-.793 0-1.51-.387-2.012-.888-.492-.492-.874-1.193-.888-1.969L3.811 6.9H2.649a.9.9 0 0 1 0-1.8h4.1V4c0-.793.387-1.51.888-2.012.501-.501 1.219-.888 2.012-.888zM6.546 19.936l.003.064c0 .207.113.49.361.738.249.249.531.362.739.362h8c.207 0 .49-.113.738-.362.248-.248.361-.53.361-.738l.003-.064.93-13.036H5.616zM9.649 10.1a.9.9 0 0 1 .9.9v6a.9.9 0 0 1-1.8 0v-6a.9.9 0 0 1 .9-.9m4 0a.9.9 0 0 1 .9.9v6a.9.9 0 0 1-1.8 0v-6a.9.9 0 0 1 .9-.9m-4-7.2c-.208 0-.49.113-.739.362-.248.248-.361.53-.361.738v1.1h6.2V4c0-.207-.114-.49-.362-.738-.249-.249-.531-.362-.738-.362z"></path>
                  </svg>
                </span>
              </Popconfirm>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ChatHistoryPopup;

