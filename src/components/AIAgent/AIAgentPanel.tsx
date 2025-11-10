import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useCanvasStore } from '../../store/canvasStore';
import { UnifiedMessage } from '../../types/chat';
import { mergeMessages } from '../../services/messageConverter';
import { chatLocalStorage } from '../../services/chatLocalStorage';
import { useMessageProcessing } from './hooks/useMessageProcessing';
import { useFileUpload } from './hooks/useFileUpload';
import ChatHeader from './components/ChatHeader';
import EmptyState from './components/EmptyState';
import MessageList from './components/MessageList';
import ChatInput from './components/ChatInput';
import './AIAgentPanel.css';

interface AIAgentPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SuggestedTask {
  id: string;
  title: string;
  description: string;
  images: string[];
}

const AIAgentPanel: React.FC<AIAgentPanelProps> = ({ isOpen, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);

  const {
    currentMessages,
    currentChatId,
    chats,
    messagesByChat,
    sendMessage,
    sendCancelCommand,
    createChat,
    switchChat,
    connectWebSocket,
    disconnectWebSocket,
    loadChatHistory,
    initializeChats,
    wsState,
  } = useChatStore();
  const { currentProjectId } = useCanvasStore();

  // 使用文件上传 hook
  const {
    attachedFiles,
    fileInputRef,
    handleFileSelect,
    handleFileChange,
    handleRemoveFile,
    clearFiles,
  } = useFileUpload();

  // 推荐任务数据

  const suggestedTasks: SuggestedTask[] = [
    {
      id: '1',
      title: 'Wine List',
      description: 'Mimic this effect to generate a poster of a cocktail, the Aperol Orange Light Cocktail, Cocktail ratios and descriptions are labeled in creative text, with artistic floral lettering.',
      images: [
        'https://assets-persist.lovart.ai/agent_images/36b311de-01ed-45c0-ad49-feb40191b922.png',
        'https://assets-persist.lovart.ai/agent_images/c07682f0-3b0a-4779-b78f-92f9e31ff5d5.png',
        'https://assets-persist.lovart.ai/agent_images/40857c4a-fd4a-4a72-9994-458ab22b6935.png',
      ],
    },
    {
      id: '2',
      title: 'Coffee Shop Branding',
      description: 'you are a brand design expert, generate a set of branding materials for my Coffee shop called "Réel" (brandmark\\ wordmark\\ the new product packaging & Social Media Integration)',
      images: [
        'https://assets-persist.lovart.ai/agent_images/0dc7c1fa-db77-4bfe-a45c-dfbfd9f95f7c.png',
        'https://assets-persist.lovart.ai/agent_images/5e947e8d-117e-4736-b6d0-5d16f0b1c3ce.png',
        'https://assets-persist.lovart.ai/agent_images/401eaa50-e249-4f2b-9ddc-c438891b681e.png',
      ],
    },
    {
      id: '3',
      title: 'Story Board',
      description: 'I NEED A STORY BOARD FOR THIS SCRIPT 🎞️ Narrative (Full VO / captions): [0–5s] She found his voice in a shoebox. (Static shot: an old Converse shoebox opens. Inside: tangled cassette ribbons, a photo strip, a tape marked "For Jaya. Play alone.") [5–10s] Some memories don\'t fade — they hiss and crackle. (Close-up: Jaya slips a tape into a brick-red boombox. Her fingers hesitate. Then, click.) [10–15s] Her name is Jaya. She\'s twenty now. (Snorricam: she walks through an old colony neighborhood',
      images: [
        'https://assets-persist.lovart.ai/sd-images/b78e17e19e1af01860a108c5627530728f6b9dbdc9124ab04ad2107bcab18d6b.png',
        'https://assets-persist.lovart.ai/sd-images/de28e4fed419f0e733f8335c4957552da1602913e46f909dcd35406396e1f0e2.png',
        'https://assets-persist.lovart.ai/sd-images/0c731b603d299443073596774837797bf311cc16cb223495597d19a78f6a0163.png',
      ],
    },
  ];

  // 初始化 WebSocket 连接
  useEffect(() => {
    if (isOpen) {
      initializeChats(currentProjectId);
      connectWebSocket();
    } else {
      disconnectWebSocket();
    }

    return () => {
      if (!isOpen) {
        disconnectWebSocket();
      }
    };
  }, [isOpen, currentProjectId, initializeChats, connectWebSocket, disconnectWebSocket]);

  useEffect(() => {
    if (currentChatId) {
      loadChatHistory(currentChatId);
    }
  }, [currentChatId, loadChatHistory]);

  // 从 store 获取消息并转换为可渲染格式
  const unifiedMessages: UnifiedMessage[] = currentMessages || [];
  const renderableMessages = mergeMessages(unifiedMessages);

  // 使用消息处理 hook
  const { isProcessing, chatTitle } = useMessageProcessing(unifiedMessages, wsState);

  const handleGenerate = async () => {
    // 如果没有文本且没有附件，不发送
    if (!prompt.trim() && attachedFiles.length === 0) return;

    // 检查是否所有文件都已上传完成
    const uploadingFiles = attachedFiles.filter((f) => f.uploading);
    if (uploadingFiles.length > 0) {
      console.warn('Please wait for files to finish uploading');
      return;
    }

    const userMessage = prompt.trim();
    const imageList = attachedFiles.filter((f) => f.type === 'image' && f.url).map((f) => f.url!);
    const videoList = attachedFiles.filter((f) => f.type === 'video' && f.url).map((f) => f.url!);
    const documentList = attachedFiles.filter((f) => f.type === 'document' && f.url).map((f) => f.url!);

    setPrompt('');
    clearFiles();

    try {
      if (!currentChatId) {
        createChat(currentProjectId);
      }
      await sendMessage(userMessage, undefined, imageList, videoList, documentList);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleUseTask = (task: SuggestedTask) => {
    setPrompt(task.description);
  };

  // 处理取消命令
  const handleCancel = () => {
    sendCancelCommand(currentChatId || undefined);
  };

  // 检查是否存在新对话（标题为"新对话"且没有消息）
  const findNewChat = useCallback(async (): Promise<string | null> => {
    // 先检查内存中的消息
    const newChat = chats.find((chat) => {
      if (chat.projectId !== currentProjectId) return false;
      if (chat.title !== '新对话') return false;
      const messages = messagesByChat[chat.id] || [];
      return messages.length === 0;
    });

    if (newChat) {
      // 如果内存中没有消息，再检查本地存储
      const messages = messagesByChat[newChat.id] || [];
      if (messages.length === 0) {
        try {
          const localMessages = await chatLocalStorage.getChatMessages(newChat.id);
          // 如果本地存储也没有消息，说明是新对话
          if (!localMessages || localMessages.length === 0) {
            return newChat.id;
          }
        } catch (error) {
          // 如果读取失败，认为没有消息
          return newChat.id;
        }
      }
      // 如果内存中有消息，说明不是新对话
      return null;
    }

    return null;
  }, [chats, messagesByChat, currentProjectId]);

  // 处理新聊天
  const handleNewChat = async () => {
    // 先检查是否已存在新对话
    const existingNewChatId = await findNewChat();

    if (existingNewChatId) {
      // 如果已存在新对话，切换到它
      await switchChat(existingNewChatId);
      await loadChatHistory(existingNewChatId);
    } else {
      // 如果不存在新对话，创建新对话
      const newChatId = createChat(currentProjectId);
      await switchChat(newChatId);
    }

    // 清空输入框和附件
    setPrompt('');
    clearFiles();
  };

  // 判断新对话按钮是否应该被禁用
  const [isNewChatDisabled, setIsNewChatDisabled] = useState(false);

  useEffect(() => {
    const checkNewChat = async () => {
      const newChatId = await findNewChat();
      // 如果存在新对话且当前就在新对话中，禁用按钮
      setIsNewChatDisabled(newChatId !== null && currentChatId === newChatId);
    };
    checkNewChat();
  }, [findNewChat, currentChatId]);

  return (
    <>
      {/* 遮罩层 */}
      {isOpen && (
        <div
          className={`ai-panel-overlay ${isOpen ? 'visible' : ''}`}
          onClick={onClose}
        />
      )}

      {/* 面板容器 */}
      <div
        id="agent-panel-container"
        className={`agent-panel-container ${isOpen ? 'open' : ''}`}
        ref={panelRef}
      >
        <aside className="agent-panel-aside">
          <div className="agent-chat-container">
            <div className="drop-zone-container">
              <div className="agent-chat-content-wrapper">
                {/* 头部菜单 */}
                <ChatHeader
                  currentChatId={currentChatId}
                  chatTitle={chatTitle}
                  isNewChatDisabled={isNewChatDisabled}
                  onNewChat={handleNewChat}
                  onClose={onClose}
                />

                {/* 内容区域 */}
                <div id="agent-chat-sessions" className="agent-chat-sessions">
                  {renderableMessages.length === 0 ? (
                    <EmptyState
                      suggestedTasks={suggestedTasks}
                      onUseTask={handleUseTask}
                    />
                  ) : (
                    <MessageList
                      renderableMessages={renderableMessages}
                      processing={isProcessing}
                    />
                  )}
                </div>

                {/* 输入区域 */}
                <ChatInput
                  prompt={prompt}
                  attachedFiles={attachedFiles}
                  processing={isProcessing}
                  fileInputRef={fileInputRef}
                  onPromptChange={setPrompt}
                  onGenerate={handleGenerate}
                  onCancel={handleCancel}
                  onFileSelect={handleFileSelect}
                  onFileChange={handleFileChange}
                  onRemoveFile={handleRemoveFile}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default AIAgentPanel;
