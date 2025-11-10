import { create } from 'zustand';
import {
  getChatMessages,
  getChatList,
  deleteChat as deleteChatApi,
} from '../services/api';
import { chatWsService } from '../services/chatWsService';
import { chatMessageService } from '../services/chatMessageService';
import { useCanvasStore } from './canvasStore';
import {
  UnifiedMessage,
  WebSocketClientMessage,
  WebSocketServerMessage,
  WebSocketState,
  ChatListResponse,
} from '../types/chat';

interface Chat {
  id: string;
  title: string;
  projectId: string;
  updateTimestamp: number;
  lastMessagePreview?: string;
}

interface ChatStore {
  chats: Chat[];
  currentChatId: string | null;
  messagesByChat: Record<string, UnifiedMessage[]>;
  chatListPage: number;
  chatListTotal: number;
  chatListHasMore: boolean;
  wsState: WebSocketState;
  currentMessageId: string | null;
  currentMessages: UnifiedMessage[];

  createChat: (projectId: string) => string;
  switchChat: (chatId: string) => void;
  deleteChat: (chatId: string, projectId: string) => Promise<void>;
  loadChatHistory: (chatId: string) => Promise<void>;
  sendMessage: (
    text: string, 
    chatId?: string,
    imageList?: string[],
    videoList?: string[],
    documentList?: string[]
  ) => Promise<void>;
  sendCancelCommand: (chatId?: string) => void;
  updateMessage: (messageId: string, updates: Partial<UnifiedMessage>) => void;
  appendMessageDelta: (messageId: string, delta: string) => void;
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;
  sendWebSocketMessage: (data: unknown) => void;
  loadChatList: (projectId: string, page?: number, pageSize?: number) => Promise<void>;
  loadLastChat: (projectId: string) => Promise<string | null>;
  initializeChats: (projectId: string) => Promise<void>;
  loadMoreChats: (projectId: string) => Promise<void>;
}

const generateChatId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const useChatStore = create<ChatStore>((set, get) => {
  let wsMessageHandler: ((data: unknown) => void) | null = null;

  return {
    chats: [],
    currentChatId: null,
    messagesByChat: {},
    chatListPage: 1,
    chatListTotal: 0,
    chatListHasMore: false,
    wsState: {
      connected: false,
      connecting: false,
      error: null,
      reconnectAttempts: 0,
      lastPingTime: null,
    },
    currentMessageId: null,
    currentMessages: [],

    createChat: (projectId: string) => {
      const chatId = generateChatId();
      const chat: Chat = {
        id: chatId,
        title: '新对话',
        projectId,
        updateTimestamp: Date.now(),
      };

      set((state: ChatStore) => ({
        chats: [chat, ...state.chats],
        currentChatId: chatId,
        messagesByChat: {
          ...state.messagesByChat,
          [chatId]: [],
        },
        currentMessages: [],
      }));

      // 不再保存到本地存储，服务端是唯一数据源

      return chatId;
    },

    switchChat: (chatId: string) => {
      const state = get();
      const messages = state.messagesByChat[chatId] || [];
      
      set({
        currentChatId: chatId,
        currentMessages: messages,
      });
    },

    deleteChat: async (chatId: string, projectId: string) => {
      try {
        // 从服务端删除
        await deleteChatApi(chatId, projectId);

        // 更新状态
        set((state: ChatStore) => {
          const newChats = state.chats.filter((chat: Chat) => chat.id !== chatId);
          const newMessagesByChat = { ...state.messagesByChat };
          delete newMessagesByChat[chatId];

          // 如果删除的是当前聊天，切换到其他聊天或清空
          let newCurrentChatId = state.currentChatId;
          let newCurrentMessages = state.currentMessages;

          if (state.currentChatId === chatId) {
            if (newChats.length > 0) {
              newCurrentChatId = newChats[0].id;
              newCurrentMessages = newMessagesByChat[newCurrentChatId] || [];
            } else {
              newCurrentChatId = null;
              newCurrentMessages = [];
            }
          }

          return {
            chats: newChats,
            messagesByChat: newMessagesByChat,
            currentChatId: newCurrentChatId,
            currentMessages: newCurrentMessages,
          };
        });
      } catch (error) {
        console.error('Failed to delete chat:', error);
        throw error;
      }
    },

    loadChatHistory: async (chatId: string) => {
      try {
        // 直接从服务端加载
        const messages = await getChatMessages(chatId);

        // 更新状态
        set((state: ChatStore) => ({
          messagesByChat: {
            ...state.messagesByChat,
            [chatId]: messages,
          },
          currentMessages: state.currentChatId === chatId ? messages : state.currentMessages,
        }));
      } catch (error) {
        console.error('Failed to load chat history:', error);
        throw error;
      }
    },

    sendMessage: async (
      text: string, 
      chatId?: string,
      imageList?: string[],
      videoList?: string[],
      documentList?: string[]
    ) => {
      const state = get();
      const projectId = useCanvasStore.getState().currentProjectId;
      const targetChatId = chatId || state.currentChatId || get().createChat(projectId);

      // 创建用户消息
      const userMessage = chatMessageService.createUserMessage(
        text, 
        targetChatId, 
        projectId,
        imageList,
        videoList,
        documentList
      );

      // 立即添加到状态
      set((state: ChatStore) => {
        const messages = state.messagesByChat[targetChatId] || [];
        const newMessages = [...messages, userMessage];

        return {
          messagesByChat: {
            ...state.messagesByChat,
            [targetChatId]: newMessages,
          },
          currentMessages: state.currentChatId === targetChatId ? newMessages : state.currentMessages,
          currentMessageId: userMessage.id,
        };
      });

      // 更新聊天标题
      const title = chatMessageService.extractChatTitle([userMessage]);
      const chat = state.chats.find((c: Chat) => c.id === targetChatId);
      if (chat) {
        const updatedChat = {
          ...chat,
          title,
          updateTimestamp: Date.now(),
        };
        set((state: ChatStore) => ({
          chats: state.chats.map((c: Chat) => (c.id === targetChatId ? updatedChat : c)),
        }));
      }

      // 通过 WebSocket 发送消息
      const wsMessage: WebSocketClientMessage = {
        ...userMessage,
        source: 'client',
      };
      get().sendWebSocketMessage(wsMessage);
    },

    sendCancelCommand: (chatId?: string) => {
      const state = get();
      const projectId = useCanvasStore.getState().currentProjectId;
      const targetChatId = chatId || state.currentChatId;
      
      if (!targetChatId) {
        console.warn('No chat ID available for cancel command');
        return;
      }

      // 创建取消命令消息
      const cancelMessage = chatMessageService.createUserCommandMessage(
        'cancel',
        targetChatId,
        projectId
      );

      // 通过 WebSocket 发送消息
      const wsMessage: WebSocketClientMessage = {
        ...cancelMessage,
        source: 'client',
      };
      get().sendWebSocketMessage(wsMessage);
    },

    updateMessage: (messageId: string, updates: Partial<UnifiedMessage>) => {
      set((state: ChatStore) => {
        const newMessagesByChat = { ...state.messagesByChat };
        let updated = false;

        for (const chatId in newMessagesByChat) {
          const messages = newMessagesByChat[chatId];
          const index = messages.findIndex((msg: UnifiedMessage) => msg.id === messageId);
          if (index !== -1) {
            newMessagesByChat[chatId] = messages.map((msg: UnifiedMessage, i: number) =>
              i === index ? { ...msg, ...updates } : msg
            );
            updated = true;
            break;
          }
        }

        if (!updated) return state;

        const currentChatId = state.currentChatId;
        const newCurrentMessages = currentChatId
          ? newMessagesByChat[currentChatId] || []
          : state.currentMessages;

        return {
          messagesByChat: newMessagesByChat,
          currentMessages: newCurrentMessages,
        };
      });
    },

    appendMessageDelta: (messageId: string, delta: string) => {
      set((state: ChatStore) => {
        const newMessagesByChat = { ...state.messagesByChat };
        let updated = false;

        for (const chatId in newMessagesByChat) {
          const messages = newMessagesByChat[chatId];
          const index = messages.findIndex((msg: UnifiedMessage) => msg.id === messageId);
          if (index !== -1) {
            const message = messages[index];
            const payload = message.payload as { content?: { text?: string } };
            const currentText = payload.content?.text || '';
            const newText = currentText + delta;

            newMessagesByChat[chatId] = messages.map((msg: UnifiedMessage, i: number) =>
              i === index
                ? {
                    ...msg,
                    payload: {
                      ...payload,
                      content: {
                        ...payload.content,
                        text: newText,
                      },
                    },
                  }
                : msg
            );
            updated = true;
            break;
          }
        }

        if (!updated) return state;

        const currentChatId = state.currentChatId;
        const newCurrentMessages = currentChatId
          ? newMessagesByChat[currentChatId] || []
          : state.currentMessages;

        return {
          messagesByChat: newMessagesByChat,
          currentMessages: newCurrentMessages,
        };
      });
    },

    connectWebSocket: () => {
      const state = get();
      if (state.wsState.connected || state.wsState.connecting) {
        return;
      }

      set({
        wsState: {
          ...state.wsState,
          connecting: true,
          error: null,
        },
      });

      // 设置消息处理器
      wsMessageHandler = (data: unknown) => {
        const serverMessage = data as WebSocketServerMessage;
        const state = get();

        // 处理不同类型的服务器消息
        if (serverMessage.event === 'display.content.append') {
          const payload = serverMessage.payload as {
            streamState?: 'streaming' | 'completed';
            content?: { contentId?: string; type?: string; text?: string; artifactId?: string };
          };

          if (payload.content?.type === 'text' && payload.content.contentId) {
            const contentId = payload.content.contentId;
            const chatId = serverMessage.metadata.chatId;
            const messages = state.messagesByChat[chatId] || [];
            
            // 在所有消息中查找（不仅限于 currentMessages）
            const existingMessageIndex = messages.findIndex(
              (msg: UnifiedMessage) =>
                msg.event === 'display.content.append' &&
                (msg.payload as { content?: { contentId?: string } }).content?.contentId === contentId
            );

            if (existingMessageIndex !== -1) {
              // 更新现有消息
              const existingMessage = messages[existingMessageIndex];
              
              if (payload.streamState === 'streaming') {
                const currentText = (existingMessage.payload as { content?: { text?: string } }).content?.text || '';
                const newText = payload.content.text || '';
                
                // 处理流式追加：如果 newText 是完整文本（以 currentText 开头），提取增量部分
                // 否则，假设 newText 是增量文本，直接追加
                let delta = '';
                if (newText.startsWith(currentText)) {
                  // newText 是完整文本，提取增量
                  delta = newText.slice(currentText.length);
                } else {
                  // newText 是增量文本，直接使用
                  delta = newText;
                }
                
                if (delta) {
                  // 直接更新消息数组，不依赖 id
                  const updatedMessages = [...messages];
                  const updatedMessage = {
                    ...existingMessage,
                    payload: {
                      ...existingMessage.payload,
                      streamState: payload.streamState,
                      content: {
                        ...(existingMessage.payload as { content?: Record<string, unknown> }).content,
                        text: currentText + delta,
                      },
                    },
                  };
                  updatedMessages[existingMessageIndex] = updatedMessage;

                  set((state: ChatStore) => ({
                    messagesByChat: {
                      ...state.messagesByChat,
                      [chatId]: updatedMessages,
                    },
                    currentMessages: state.currentChatId === chatId ? updatedMessages : state.currentMessages,
                  }));
                } else {
                  // 只更新 streamState
                  const updatedMessages = [...messages];
                  const updatedMessage = {
                    ...existingMessage,
                    payload: {
                      ...existingMessage.payload,
                      streamState: payload.streamState,
                    },
                  };
                  updatedMessages[existingMessageIndex] = updatedMessage;

                  set((state: ChatStore) => ({
                    messagesByChat: {
                      ...state.messagesByChat,
                      [chatId]: updatedMessages,
                    },
                    currentMessages: state.currentChatId === chatId ? updatedMessages : state.currentMessages,
                  }));
                }
              } else {
                // 流式完成，更新最终状态
                const currentText = (existingMessage.payload as { content?: { text?: string } }).content?.text || '';
                const finalText = payload.content.text || '';
                
                // 如果最终文本与当前文本不同，更新文本内容
                let updatedText = finalText;
                if (finalText !== currentText) {
                  // 如果 finalText 是完整文本，直接使用；否则追加
                  updatedText = finalText.startsWith(currentText) ? finalText : currentText + finalText;
                }
                
                const updatedMessages = [...messages];
                const updatedMessage = {
                  ...existingMessage,
                  payload: {
                    ...existingMessage.payload,
                    streamState: payload.streamState,
                    content: {
                      ...(existingMessage.payload as { content?: Record<string, unknown> }).content,
                      ...payload.content,
                      text: updatedText,
                    },
                  },
                };
                updatedMessages[existingMessageIndex] = updatedMessage;

                set((state: ChatStore) => ({
                  messagesByChat: {
                    ...state.messagesByChat,
                    [chatId]: updatedMessages,
                  },
                  currentMessages: state.currentChatId === chatId ? updatedMessages : state.currentMessages,
                }));
              }
            } else {
              // 添加新消息
              const newMessages = [...messages, serverMessage];

              set((state: ChatStore) => ({
                messagesByChat: {
                  ...state.messagesByChat,
                  [chatId]: newMessages,
                },
                currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
                currentMessageId: serverMessage.id,
              }));

              // 不再保存到本地存储
            }
          } else if (payload.content?.type === 'artifact') {
            // Artifact 占位符
            const chatId = serverMessage.metadata.chatId;
            const messages = state.messagesByChat[chatId] || [];
            const newMessages = [...messages, serverMessage];

            set((state: ChatStore) => ({
              messagesByChat: {
                ...state.messagesByChat,
                [chatId]: newMessages,
              },
              currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
            }));

            // 不再保存到本地存储
          }
        } else if (serverMessage.event === 'display.plan.create') {
          // 计划创建
          const chatId = serverMessage.metadata.chatId;
          const messages = state.messagesByChat[chatId] || [];
          const newMessages = [...messages, serverMessage];

          set((state: ChatStore) => ({
            messagesByChat: {
              ...state.messagesByChat,
              [chatId]: newMessages,
            },
            currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
          }));

          // 不再保存到本地存储
        } else if (serverMessage.event === 'update.artifact.data') {
          // Artifact 数据更新
          const payload = serverMessage.payload as { artifactId?: string };
          const chatId = serverMessage.metadata.chatId;
          const messages = state.messagesByChat[chatId] || [];

          // 查找对应的 artifact 占位符消息并更新
          const artifactIndex = messages.findIndex(
            (msg: UnifiedMessage) =>
              msg.event === 'display.content.append' &&
              (msg.payload as { content?: { artifactId?: string } }).content?.artifactId === payload.artifactId
          );

          if (artifactIndex !== -1) {
            const newMessages = [...messages];
            newMessages[artifactIndex] = {
              ...newMessages[artifactIndex],
              payload: {
                ...newMessages[artifactIndex].payload,
                ...serverMessage.payload,
              },
            };

            set((state: ChatStore) => ({
              messagesByChat: {
                ...state.messagesByChat,
                [chatId]: newMessages,
              },
              currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
            }));

            // 不再保存到本地存储
          } else {
            // 如果没有找到占位符，直接添加
            const newMessages = [...messages, serverMessage];
            set((state: ChatStore) => ({
              messagesByChat: {
                ...state.messagesByChat,
                [chatId]: newMessages,
              },
              currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
            }));

            // 不再保存到本地存储
          }
        } else if (serverMessage.event === 'update.step.status') {
          // 步骤状态更新（用于更新 plan 中的步骤）
          const chatId = serverMessage.metadata.chatId;
          const messages = state.messagesByChat[chatId] || [];
          // 这个事件主要用于更新 plan，不需要单独显示
          // 但需要保存到历史记录中
          const newMessages = [...messages, serverMessage];

          set((state: ChatStore) => ({
            messagesByChat: {
              ...state.messagesByChat,
              [chatId]: newMessages,
            },
            currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
          }));

          // 不再保存到本地存储
        } else if (serverMessage.event === 'system.turn.start' || serverMessage.event === 'system.turn.end') {
          // 会话开始/结束事件
          const chatId = serverMessage.metadata.chatId;
          const messages = state.messagesByChat[chatId] || [];
          const newMessages = [...messages, serverMessage];

          set((state: ChatStore) => ({
            messagesByChat: {
              ...state.messagesByChat,
              [chatId]: newMessages,
            },
            currentMessages: state.currentChatId === chatId ? newMessages : state.currentMessages,
          }));

          // 不再保存到本地存储
        }
      };

      chatWsService.on('open', () => {
        set({
          wsState: {
            connected: true,
            connecting: false,
            error: null,
            reconnectAttempts: 0,
            lastPingTime: Date.now(),
          },
        });
      });

      chatWsService.on('message', wsMessageHandler);

      chatWsService.on('error', (data: unknown) => {
        const errorData = data as { message?: string };
        set((state: ChatStore) => ({
          wsState: {
            ...state.wsState,
            connected: false,
            connecting: false,
            error: errorData.message || 'WebSocket error',
          },
        }));
      });

      chatWsService.on('close', () => {
        set((state: ChatStore) => ({
          wsState: {
            ...state.wsState,
            connected: false,
            connecting: false,
          },
        }));
      });

      // 连接 WebSocket
      chatWsService.connect();
    },

    disconnectWebSocket: () => {
      if (wsMessageHandler) {
        chatWsService.off('message', wsMessageHandler);
        chatWsService.off('open', () => {});
        chatWsService.off('error', () => {});
        chatWsService.off('close', () => {});
        wsMessageHandler = null;
      }

      chatWsService.disconnect();

      set({
        wsState: {
          connected: false,
          connecting: false,
          error: null,
          reconnectAttempts: 0,
          lastPingTime: null,
        },
      });
    },

    sendWebSocketMessage: (data: unknown) => {
      const state = get();
      if (!state.wsState.connected) {
        console.warn('WebSocket is not connected, attempting to connect...');
        get().connectWebSocket();
        // 等待连接后再发送
        setTimeout(() => {
          if (get().wsState.connected) {
            chatWsService.send(data as WebSocketClientMessage);
          } else {
            console.error('Failed to send message: WebSocket not connected');
          }
        }, 1000);
        return;
      }

      try {
        chatWsService.send(data as WebSocketClientMessage);
      } catch (error) {
        console.error('Failed to send WebSocket message:', error);
        set((state: ChatStore) => ({
          wsState: {
            ...state.wsState,
            error: error instanceof Error ? error.message : 'Failed to send message',
          },
        }));
      }
    },

    loadChatList: async (projectId: string, page: number = 1, pageSize: number = 100) => {
      try {
        const response: ChatListResponse = await getChatList(projectId, page, pageSize);

        // 转换为 Chat 格式
        const chats: Chat[] = response.data.map((item) => ({
          id: String(item.id),
          title: item.title,
          projectId: String(item.projectId),
          updateTimestamp: item.updateTimestamp,
        }));

        // 直接使用服务端数据
        set({
          chats: chats,
          chatListPage: response.page,
          chatListTotal: response.total,
          chatListHasMore: response.page * response.pageSize < response.total,
        });
      } catch (error) {
        console.error('Failed to load chat list:', error);
        throw error;
      }
    },

    loadLastChat: async (projectId: string) => {
      try {
        await get().loadChatList(projectId, 1, 1);
        const state = get();
        if (state.chats.length > 0) {
          const lastChatId = state.chats[0].id;
          get().switchChat(lastChatId);
          await get().loadChatHistory(lastChatId);
          return lastChatId;
        }
        return null;
      } catch (error) {
        console.error('Failed to load last chat:', error);
        return null;
      }
    },

    initializeChats: async (projectId: string) => {
      try {
        // 先尝试加载最后一个聊天
        const lastChatId = await get().loadLastChat(projectId);
        if (lastChatId) {
          return;
        }

        // 如果没有聊天，加载聊天列表
        await get().loadChatList(projectId);
      } catch (error) {
        console.error('Failed to initialize chats:', error);
      }
    },

    loadMoreChats: async (projectId: string) => {
      const state = get();
      if (!state.chatListHasMore) {
        return;
      }
      
      try {
        await get().loadChatList(projectId, state.chatListPage + 1);
      } catch (error) {
        console.error('Failed to load more chats:', error);
      }
    },
  };
});

