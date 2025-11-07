import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Popconfirm } from 'antd';
import { useChatStore } from '../../store/chatStore';
import { useCanvasStore } from '../../store/canvasStore';
import './ChatHistoryPopup.css';

interface ChatHistoryPopupProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement>;
}

const ChatHistoryPopup: React.FC<ChatHistoryPopupProps> = ({ isOpen, onClose, anchorRef }) => {
  const { chats, currentChatId, switchChat, deleteChat, loadChatHistory, loadChatList } = useChatStore();
  const { currentProjectId } = useCanvasStore();
  const popupRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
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

  useEffect(() => {
    if (!isOpen || !anchorRef.current) return;

    const updatePosition = () => {
      if (anchorRef.current && popupRef.current) {
        const anchorRect = anchorRef.current.getBoundingClientRect();
        const popupWidth = 288;
        
        setPosition({
          top: anchorRect.bottom + 8,
          left: anchorRect.left + (anchorRect.width / 2) - (popupWidth / 2),
        });
      }
    };

    const timeoutId = setTimeout(updatePosition, 0);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, anchorRef]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        popupRef.current &&
        !popupRef.current.contains(target) &&
        anchorRef.current &&
        !anchorRef.current.contains(target)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, anchorRef]);

  const handleChatClick = async (chatId: string) => {
    try {
      switchChat(chatId);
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
    <div
      data-radix-popper-content-wrapper=""
      style={{
        position: 'fixed',
        right: '70px',
        top: '52px',
        transform: `translate(${position.left}px, ${position.top}px)`,
        minWidth: 'max-content',
        zIndex: 1000,
      }}
    >
      <div
        data-side="bottom"
        data-align="end"
        data-state={isOpen ? 'open' : 'closed'}
        role="dialog"
        className="lovart-menu-popover-inner z-[1000] animate-in fade-in-0 zoom-in-95 duration-100 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-75"
        tabIndex={-1}
        style={{
          padding: '0px',
          boxShadow: 'none',
          background: 'transparent',
        }}
      >
        <div className="border-panel box-border flex rounded-xl bg-white/95 shadow-panel backdrop-blur-lg chat-history-popup w-72 flex-col gap-2 p-3 outline outline-[0.5px] outline-offset-[-0.5px] outline-neutral-g4">
          <div className="inline-flex h-8 items-center justify-start self-stretch">
            <div className="Tittle text-Text-&amp;-Icon-offBlack flex-1 justify-start font-['Inter'] text-sm font-medium">历史对话</div>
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
                    {chat.lastMessagePreview || chat.title || '新对话'}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Popconfirm
                    title="确认删除对话？"
                    description="对话删除后不可恢复，已生成的图片仍保留在画布。"
                    onConfirm={() => handleConfirmDelete(chat.id)}
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ style: { background: '#2F3640', borderColor: '#2F3640' } }}
                    placement="bottom"
                  >
                    <span
                      type="button"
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
      </div>
    </div>
  );
};

export default ChatHistoryPopup;

