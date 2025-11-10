import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Popover } from 'antd';
import { useChatStore } from '../../store/chatStore';
import { useCanvasStore } from '../../store/canvasStore';
import { UnifiedMessage } from '../../types/chat';
import { mergeMessages, RenderableMessage } from '../../services/messageConverter';
import { uploadFile } from '../../services/api';
import { chatLocalStorage } from '../../services/chatLocalStorage';
import ChatHistoryPopup from './ChatHistoryPopup';
import TextContent from './TextContent';
import PlanContent from './PlanContent';
import ArtifactContent from './ArtifactContent';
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

interface AttachedFile {
  id: string;
  file: File;
  url?: string; // 上传后的URL
  type: 'image' | 'video' | 'document';
  preview?: string; // 预览URL（base64或blob）
  uploading?: boolean;
  error?: string;
}

const AIAgentPanel: React.FC<AIAgentPanelProps> = ({ isOpen, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [isHistoryPopupOpen, setIsHistoryPopupOpen] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const historyButtonRef = useRef<HTMLButtonElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // 清理预览URL
  useEffect(() => {
    return () => {
      attachedFiles.forEach((f) => {
        if (f.preview) {
          URL.revokeObjectURL(f.preview);
        }
      });
    };
  }, [attachedFiles]);

  // 从 store 获取 UnifiedMessage[] 格式的消息
  const unifiedMessages: UnifiedMessage[] = currentMessages || [];
  const renderableMessages = mergeMessages(unifiedMessages);

  // 判断消息处理状态：检查最新的 session 是否收到 system.turn.end
  const isProcessing = (): boolean => {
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
  };

  const processing = isProcessing();

  // 获取聊天标题：第一条用户消息的文本
  const getChatTitle = (): string => {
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
  };

  const chatTitle = getChatTitle();

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [renderableMessages]);

  const handleInputChange = () => {
    if (inputRef.current) {
      setPrompt(inputRef.current.textContent || '');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  // 处理文件选择
  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  // 处理文件上传
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // 验证文件大小和类型
    const maxSize = 50 * 1024 * 1024; // 50MB
    const validFiles: File[] = [];
    
    Array.from(files).forEach((file) => {
      if (file.size > maxSize) {
        alert(`文件 ${file.name} 超过 50MB 大小限制`);
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length === 0) return;

    const newFiles: AttachedFile[] = validFiles.map((file) => {
      const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      let type: 'image' | 'video' | 'document' = 'document';
      let preview: string | undefined;

      if (file.type.startsWith('image/')) {
        type = 'image';
        preview = URL.createObjectURL(file);
      } else if (file.type.startsWith('video/')) {
        type = 'video';
        preview = URL.createObjectURL(file);
      }

      return {
        id,
        file,
        type,
        preview,
        uploading: true,
      };
    });

    setAttachedFiles((prev) => [...prev, ...newFiles]);

    // 并行上传文件
    const uploadPromises = newFiles.map(async (fileItem) => {
      try {
        const url = await uploadFile(fileItem.file, fileItem.type);
        setAttachedFiles((prev) =>
          prev.map((f) =>
            f.id === fileItem.id
              ? { ...f, url, uploading: false }
              : f
          )
        );
      } catch (error) {
        console.error('Failed to upload file:', error);
        setAttachedFiles((prev) =>
          prev.map((f) =>
            f.id === fileItem.id
              ? { ...f, uploading: false, error: '上传失败' }
              : f
          )
        );
      }
    });

    await Promise.all(uploadPromises);

    // 清空文件输入，允许重复选择同一文件
    e.target.value = '';
  };

  // 删除附件
  const handleRemoveFile = (fileId: string) => {
    setAttachedFiles((prev) => {
      const file = prev.find((f) => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== fileId);
    });
  };

  const handleGenerate = async () => {
    // 如果没有文本且没有附件，不发送
    if (!prompt.trim() && attachedFiles.length === 0) return;

    // 检查是否所有文件都已上传完成
    const uploadingFiles = attachedFiles.filter((f) => f.uploading);
    if (uploadingFiles.length > 0) {
      // 可以显示提示或等待上传完成
      console.warn('Please wait for files to finish uploading');
      return;
    }

    const userMessage = prompt.trim();
    const imageList = attachedFiles.filter((f) => f.type === 'image' && f.url).map((f) => f.url!);
    const videoList = attachedFiles.filter((f) => f.type === 'video' && f.url).map((f) => f.url!);
    const documentList = attachedFiles.filter((f) => f.type === 'document' && f.url).map((f) => f.url!);

    setPrompt('');
    setAttachedFiles([]);
    if (inputRef.current) {
      inputRef.current.textContent = '';
    }

    // 清理预览URL
    attachedFiles.forEach((f) => {
      if (f.preview) {
        URL.revokeObjectURL(f.preview);
      }
    });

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
    if (inputRef.current) {
      inputRef.current.textContent = task.description;
    }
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
    setAttachedFiles([]);
    if (inputRef.current) {
      inputRef.current.textContent = '';
    }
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
                <div id="agent-chat-title" className="agent-chat-title">
                  <div className="agent-chat-title-content">
                    {currentChatId && (
                      <div className="agent-chat-title-text">
                        <p title={chatTitle}>{chatTitle}</p>
                      </div>
                    )}
                  </div>
                  <div id="agent-chat-header-menus" className="agent-chat-header-menus">
                    <button 
                      className="agent-header-btn" 
                      title="新聊天" 
                      onClick={handleNewChat}
                      disabled={isNewChatDisabled}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
                        <path fill="#000" d="M11.652 1c6.076 0 11 4.925 11 11s-4.925 11-11 11a10.95 10.95 0 0 1-5.302-1.362l-4.096.984a1 1 0 0 1-1.206-1.206l.981-4.087A10.95 10.95 0 0 1 .652 12c0-6.075 4.925-11 11-11m0 1.8a9.2 9.2 0 0 0-8.048 13.656l.34.612-.841 3.498 3.504-.841.612.336A9.2 9.2 0 1 0 11.653 2.8m.496 4.2c.22 0 .4.18.4.4v3.7h3.704c.22 0 .4.18.4.4v1a.4.4 0 0 1-.4.4h-3.704v3.7a.4.4 0 0 1-.4.4h-1a.4.4 0 0 1-.4-.4v-3.7H7.052a.4.4 0 0 1-.4-.4v-1c0-.22.179-.4.4-.4h3.694V7.4c0-.22.18-.4.4-.4z"/>
                      </svg>
                    </button>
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
                      destroyTooltipOnHide
                    >
                      <button
                        ref={historyButtonRef}
                        className="agent-header-btn"
                        title="历史"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
                          <path fill="#000" d="M15.18 8a7.537 7.537 0 1 1 0 15.074A7.537 7.537 0 0 1 15.18 8m0 1.8a5.737 5.737 0 0 0 0 11.473 5.737 5.737 0 0 0 0-11.473m-9.185 6.595c.22 0 .4.18.4.4v1.201a.4.4 0 0 1-.4.4H.985a.4.4 0 0 1-.401-.4v-1.2c0-.221.18-.4.4-.4zM15.145 12c.221 0 .4.18.4.4v3.08l2.012 1.163a.4.4 0 0 1 .145.546l-.5.866a.4.4 0 0 1-.546.146l-2.912-1.681V12.4c0-.22.18-.4.4-.4zm-9.15-2.8c.22 0 .399.179.399.4v1.2a.4.4 0 0 1-.4.4H1.05a.4.4 0 0 1-.4-.4V9.6c0-.221.179-.4.4-.4zm16.322-7.197c.221 0 .4.18.4.4v1.2a.4.4 0 0 1-.4.4H1.05a.4.4 0 0 1-.4-.4v-1.2c0-.22.179-.4.4-.4z"/>
                        </svg>
                      </button>
                    </Popover>
                    {/* <button className="agent-header-btn" title="搜索文件">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
                        <path fill="#000" d="M18.893 1.982a2.22 2.22 0 0 1 1.99 2.226l-.073 9.388A4.98 4.98 0 0 1 22.15 17a4.98 4.98 0 0 1-1.013 3.014l1.13 1.13a.4.4 0 0 1 0 .566l-.707.707a.4.4 0 0 1-.566 0l-1.184-1.185a5 5 0 0 1-2.66.768c-.976 0-1.886-.28-2.655-.763H3.845l-.228-.011a2.22 2.22 0 0 1-1.991-2.235l.115-10.009c.005-.457.167-.896.454-1.247l.132-.144 5.034-5.034c.328-.328.759-.53 1.216-.577l.198-.01h9.89zM17.149 13.8a3.2 3.2 0 1 0 .001 6.401 3.2 3.2 0 0 0 0-6.401m-6.87-5.281a1.9 1.9 0 0 1-1.9 1.899H3.525l-.098 8.595a.42.42 0 0 0 .42.424h8.938a5 5 0 0 1 6.235-7.074l.065-8.169a.42.42 0 0 0-.42-.423H10.28zm-6.434.1H8.38a.1.1 0 0 0 .1-.1V3.983z"/>
                      </svg>
                    </button> */}
                    <button className="agent-header-btn" title="折叠" onClick={onClose}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
                        <path fill="#000" d="M11.036 12.117a.5.5 0 0 1 .5.5v8a.4.4 0 0 1-.4.4h-1a.4.4 0 0 1-.401-.4V15.3l-7.074 7.054a.4.4 0 0 1-.566 0l-.706-.708a.4.4 0 0 1 0-.566l7.183-7.162H3.036a.4.4 0 0 1-.4-.4v-1.002c0-.22.179-.4.4-.4zm9.787-10.472a.4.4 0 0 1 .565.001l.707.708a.4.4 0 0 1 0 .566l-7.109 7.083h5.538a.4.4 0 0 1 .4.4v1a.4.4 0 0 1-.4.401h-8a.5.5 0 0 1-.5-.5v-8c0-.222.179-.4.4-.4h1a.4.4 0 0 1 .4.4V8.62z"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {/* 内容区域 */}
                <div id="agent-chat-sessions" className="agent-chat-sessions">
                  {renderableMessages.length === 0 ? (
                    <>
                      <div className="flex-1"></div>
                      {/* 空状态：欢迎信息 */}
                      <div className="agent-welcome-section">
                        <div className="agent-logo">
                          <div className="agent-logo-circle">LO</div>
                        </div>
                        <div className="agent-welcome-title">Hi，我是你的AI设计师</div>
                        <div className="agent-welcome-subtitle">让我们开始今天的创作吧！</div>
                      </div>

                      {/* 推荐任务卡片 */}
                      <div className="agent-suggested-tasks">
                        {suggestedTasks.map((task) => (
                          <div key={task.id} className="suggested-task-card">
                            <div className="task-card-content">
                              <div className="task-card-text">
                                <div className="task-card-title">{task.title}</div>
                                <div className="task-card-description">{task.description}</div>
                                <div className="task-card-actions">
                                  <button 
                                    className="task-use-btn"
                                    onClick={() => handleUseTask(task)}
                                  >
                                    使用
                                  </button>
                                </div>
                              </div>
                              <div className="task-card-images">
                                {task.images.map((img, idx) => (
                                  <div
                                    key={idx}
                                    className={`task-image ${idx === 0 ? 'task-image-center' : idx === 1 ? 'task-image-left' : 'task-image-right'}`}
                                    style={{
                                      transform: idx === 0 
                                        ? 'translate(51px, 12px) rotate(0deg)' 
                                        : idx === 1 
                                        ? 'translate(17px, 32px) rotate(-15deg)' 
                                        : 'translate(97px, 32px) rotate(15deg)',
                                      zIndex: 3 - idx,
                                    }}
                                  >
                                    <img src={img} alt={task.title} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                        <button className="agent-switch-btn">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="15" fill="none" viewBox="0 0 14 15">
                            <path fill="#86909C" d="M12.67 5.062a.17.17 0 0 1 .284.046q.142.354.245.73a6.42 6.42 0 0 1-4.222 7.767q-.156.05-.316.093a6.42 6.42 0 0 1-6.67-2.188.23.23 0 0 1 .002-.285l.37-.463a.245.245 0 0 1 .383.01 5.37 5.37 0 0 0 5.643 1.912l.214-.063a5.37 5.37 0 0 0 3.76-4.887l-1.416-.37a.175.175 0 0 1-.087-.287zm-7.33-3.76a6.42 6.42 0 0 1 6.67 2.188.23.23 0 0 1-.003.285l-.37.462a.244.244 0 0 1-.383-.008 5.368 5.368 0 0 0-9.617 3.037l.004.006 1.406.376a.176.176 0 0 1 .088.284l-1.772 2.074a.17.17 0 0 1-.287-.043A6.4 6.4 0 0 1 .693 6.31a6.43 6.43 0 0 1 4.021-4.807q.305-.115.625-.201"/>
                          </svg>
                          <span className="agent-switch-text">切换</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex-1"></div>
                      <div className="agent-chat-messages-wrapper">
                        {(() => {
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

                          return sessions.map((session, sessionIndex) => {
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
                              <div key={sessionId} className="relative flex flex-col gap-8" data-testid={`chat-session-${sessionId}`}>
                                {/* 用户消息 */}
                                {session.userMessage && (
                                  <div className="agent-chat-user-input flex flex-col gap-3" data-testid="user-message">
                                    <div className="flex w-full items-start justify-end gap-1 pl-6">
                                      <div className="agent-chat-user-input-text-container overflow-hidden">
                                        <div 
                                          data-testid="user-message-text" 
                                          className="rounded-lg bg-[rgba(241,241,243,0.75)] px-4 py-3 cursor-text select-text font-inter whitespace-pre-wrap break-words text-[14px] font-medium leading-[160%] text-[#242423]"
                                        >
                                          {session.userMessage.content?.text || ''}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Agent 消息组 */}
                                {session.agentMessages.length > 0 && (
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
                                      {session.agentMessages.map((message) => {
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
                                {session.agentMessages.length > 0 && session.isCompleted && (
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
                                    <span className="font-[Poppins] text-sm font-medium text-[#2F3640]">Lovart 已完成当前任务</span>
                                  </div>
                                )}
                                
                                {/* Agent 任务进行中标记 */}
                                {session.agentMessages.length > 0 && session.isActive && !session.isCompleted && processing && (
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
                                    <span className="font-[Poppins] text-sm font-medium text-[#2F3640]">Lovart 正在处理中...</span>
                                  </div>
                                )}
                              </div>
                            );
                          });
                        })()}
                        <div ref={chatEndRef} />
                      </div>
                    </>
                  )}
                </div>

                {/* 输入区域 */}
                <div id="agent-chat-footer" className="agent-chat-footer">
                  {/* 文件预览区域 */}
                  {attachedFiles.length > 0 && (
                    <div className="agent-attached-files">
                      {attachedFiles.map((fileItem) => (
                        <div key={fileItem.id} className="agent-attached-file-item">
                          {fileItem.type === 'image' && fileItem.preview && (
                            <div className="agent-attached-file-preview">
                              <img src={fileItem.preview} alt={fileItem.file.name} />
                              {fileItem.uploading && (
                                <div className="agent-attached-file-overlay">
                                  <div className="agent-attached-file-spinner"></div>
                                </div>
                              )}
                              {fileItem.error && (
                                <div className="agent-attached-file-error">{fileItem.error}</div>
                              )}
                              <button
                                className="agent-attached-file-remove"
                                onClick={() => handleRemoveFile(fileItem.id)}
                                title="删除"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24">
                                  <path fill="#fff" d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                                </svg>
                              </button>
                            </div>
                          )}
                          {fileItem.type === 'video' && fileItem.preview && (
                            <div className="agent-attached-file-preview">
                              <video src={fileItem.preview} />
                              {fileItem.uploading && (
                                <div className="agent-attached-file-overlay">
                                  <div className="agent-attached-file-spinner"></div>
                                </div>
                              )}
                              {fileItem.error && (
                                <div className="agent-attached-file-error">{fileItem.error}</div>
                              )}
                              <button
                                className="agent-attached-file-remove"
                                onClick={() => handleRemoveFile(fileItem.id)}
                                title="删除"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24">
                                  <path fill="#fff" d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                                </svg>
                              </button>
                            </div>
                          )}
                          {fileItem.type === 'document' && (
                            <div className="agent-attached-file-document">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24">
                                <path fill="#666" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/>
                                <path fill="#666" d="M14 2v6h6"/>
                              </svg>
                              <span className="agent-attached-file-name" title={fileItem.file.name}>
                                {fileItem.file.name.length > 20 
                                  ? fileItem.file.name.substring(0, 20) + '...' 
                                  : fileItem.file.name}
                              </span>
                              {fileItem.uploading && (
                                <div className="agent-attached-file-spinner-small"></div>
                              )}
                              {fileItem.error && (
                                <span className="agent-attached-file-error-text">{fileItem.error}</span>
                              )}
                              <button
                                className="agent-attached-file-remove"
                                onClick={() => handleRemoveFile(fileItem.id)}
                                title="删除"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24">
                                  <path fill="#666" d="M18 6L6 18M6 6l12 12" stroke="#666" strokeWidth="2" strokeLinecap="round"/>
                                </svg>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="agent-input-container">
                    <div className="agent-input-wrapper">
                      <div
                        ref={inputRef}
                        className="agent-input-editor"
                        contentEditable
                        onInput={handleInputChange}
                        onKeyDown={handleInputKeyDown}
                        data-placeholder="请输入你的设计需求"
                      />
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                    />
                    <div className="agent-input-actions">
                      <div className="agent-input-menus">
                        <button 
                          className="agent-menu-btn" 
                          title="添加文件"
                          onClick={handleFileSelect}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                            <path fill="#000" d="M12.6 1a.4.4 0 0 1 .4.4v9.605h9.6a.4.4 0 0 1 .4.4v1.2a.4.4 0 0 1-.4.4H13V22.6a.4.4 0 0 1-.4.4h-1.2a.4.4 0 0 1-.4-.4v-9.595H1.4a.4.4 0 0 1-.4-.4v-1.2c0-.221.18-.4.4-.4H11V1.399c0-.22.18-.399.4-.399z"/>
                          </svg>
                        </button>
                        {/* <button className="agent-menu-btn" title="提及">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                            <path fill="#000" d="M7.38 2.127A10.903 10.903 0 0 1 22.9 12v1a3.902 3.902 0 0 1-7.152 2.154 4.9 4.9 0 1 1-.648-6.95V8a.901.901 0 0 1 1.8 0v5a2.1 2.1 0 0 0 2.1 2.1 2.1 2.1 0 0 0 2.1-2.1v-1a9.1 9.1 0 0 0-7.009-8.857A9.102 9.102 0 0 0 3.092 13.86a9.102 9.102 0 0 0 14.368 5.42.9.9 0 0 1 1.08 1.44 10.9 10.9 0 0 1-17.21-6.493 10.9 10.9 0 0 1 6.05-12.1M12 8.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2"/>
                          </svg>
                        </button>
                        <button className="agent-menu-btn" title="更多">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                            <path fill="#000" d="M11.645 1c6.074 0 11 4.925 11 11s-4.926 11-11 11c-6.075 0-11-4.925-11-11s4.925-11 11-11M2.489 12.9a9.2 9.2 0 0 0 7.056 8.057A15.55 15.55 0 0 1 6.732 12.9zm14.069 0a15.54 15.54 0 0 1-2.814 8.057 9.2 9.2 0 0 0 7.057-8.057zm-8.023 0a13.75 13.75 0 0 0 3.11 7.844 13.75 13.75 0 0 0 3.11-7.844zm1.009-9.856a9.2 9.2 0 0 0-7.055 8.057h4.243a15.55 15.55 0 0 1 2.812-8.057m2.1.212A13.75 13.75 0 0 0 8.536 11.1h6.22a13.75 13.75 0 0 0-3.11-7.845m2.101-.212a15.55 15.55 0 0 1 2.813 8.057H20.8a9.2 9.2 0 0 0-7.056-8.057"/>
                          </svg>
                        </button>
                        <button className="agent-menu-btn" title="设置">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                            <path fill="#000" d="M10.8 1.307a2.33 2.33 0 0 1 2.4 0l7.67 4.602A2.33 2.33 0 0 1 22 7.907v8.361a2.33 2.33 0 0 1-1.13 1.998l-7.67 4.602-.141.078a2.33 2.33 0 0 1-2.258-.078l-7.67-4.602A2.33 2.33 0 0 1 2 16.268V7.907a2.33 2.33 0 0 1 1.003-1.915l.128-.083zm-7 14.961a.53.53 0 0 0 .258.454l7.06 4.235V13.15L3.8 8.925zm9.118-3.136v7.805l7.024-4.215a.53.53 0 0 0 .258-.454v-7.34zM12.273 2.85a.53.53 0 0 0-.546 0L4.444 7.22l7.558 4.364 7.556-4.363z"/>
                          </svg>
                        </button> */}
                      </div>
                      <div className="agent-input-right">
                        {/* <button className="agent-thinking-mode-btn">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                            <path fill="#000" d="M15.485 20.14c.284 0 .515.23.515.515 0 .71-.576 1.285-1.286 1.285H9.286c-.71 0-1.286-.575-1.286-1.285 0-.284.23-.515.515-.515zM12 1.334a8 8 0 0 1 4 14.926v1.414c0 .737-.597 1.333-1.333 1.333H9.333A1.333 1.333 0 0 1 8 17.674V16.26a8 8 0 0 1 4-14.927m0 1.8a6.2 6.2 0 0 0-6.192 5.88l-.008.32A6.2 6.2 0 0 0 8.9 14.703l.899.52v1.984h4.4v-1.985l.899-.52A6.2 6.2 0 0 0 18.2 9.335l-.008-.32a6.2 6.2 0 0 0-5.873-5.873z"/>
                          </svg>
                          <span>思考模式</span>
                        </button> */}
                        {processing ? (
                          <button 
                            className="agent-cancel-btn"
                            onClick={handleCancel}
                            title="取消"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                              <path fill="#fff" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                            </svg>
                          </button>
                        ) : (
                          <button 
                            className="agent-send-btn"
                            onClick={handleGenerate}
                            disabled={!prompt.trim() && attachedFiles.length === 0}
                            title="发送"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                              <path fill="#000" d="M11.293 3.293a1 1 0 0 1 1.414 0l8 8a1 1 0 0 1-1.414 1.414L13 6.414V20a1 1 0 1 1-2 0V6.414l-6.293 6.293a1 1 0 0 1-1.414-1.414z"/>
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default AIAgentPanel;
