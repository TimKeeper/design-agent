import { create } from 'zustand';
import { Chat, ChatMessage, WebSocketState } from '../types/chat';
import {
  getChatMessages,
  getChatList,
  deleteChat,
} from '../services/api';
import { chatWsService } from '../services/chatWsService';
import { chatMessageService } from '../services/chatMessageService';
import { chatHistoryService } from '../services/chatHistoryService';
import { useCanvasStore } from './canvasStore';

interface ChatStore {
  chats: Chat[];
  currentChatId: string | null;
  messagesByChat: Record<string, ChatMessage[]>;
  chatListPage: number;
  chatListTotal: number;
  chatListHasMore: boolean;
  wsState: WebSocketState;
  currentMessageId: string | null;
  currentMessages: ChatMessage[];

  createChat: (projectId: string) => string;
  switchChat: (chatId: string) => void;
  deleteChat: (chatId: string, projectId: string) => Promise<void>;
  loadChatHistory: (chatId: string) => Promise<void>;
  sendMessage: (text: string, chatId?: string) => Promise<void>;
  updateMessage: (messageId: string, updates: Partial<ChatMessage>) => void;
  appendMessageDelta: (messageId: string, delta: string) => void;
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;
  sendWebSocketMessage: (data: unknown) => void;
  loadChatList: (projectId: string, page?: number, pageSize?: number) => Promise<void>;
  loadLastChat: (projectId: string) => Promise<string | null>;
  initializeChats: (projectId: string) => Promise<void>;
  loadMoreChats: (projectId: string) => Promise<void>;
  initializeHistoryService: () => Promise<void>;
}

const generateChatId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const generateUUID = (): string => {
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

    initializeHistoryService: async () => {
      try {
        await chatHistoryService.init();
      } catch (error) {
        console.error('Failed to initialize history service:', error);
      }
    },

    createChat: (projectId: string) => {
      const chatId = generateChatId();
      const chat: Chat = {
        id: chatId,
        projectId,
        title: '新对话',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessagePreview: '',
        messageCount: 0,
      };

      set((state) => ({
        chats: [chat, ...state.chats],
        currentChatId: chatId,
        messagesByChat: {
          ...state.messagesByChat,
          [chatId]: [],
        },
      }));

      return chatId;
    },

    switchChat: (chatId: string) => {
      const state = get();
      set({
        currentChatId: chatId,
        currentMessages: state.messagesByChat[chatId] || [],
      });
    },

    deleteChat: async (chatId: string, projectId: string) => {
      try {
        await deleteChat(chatId, projectId);
        await chatHistoryService.deleteThread(chatId);

        set((state) => {
          const newChats = state.chats.filter((c) => c.id !== chatId);
          const newMessagesByChat = { ...state.messagesByChat };
          delete newMessagesByChat[chatId];

          const newCurrentChatId =
            state.currentChatId === chatId
              ? newChats.length > 0
                ? newChats[0].id
                : null
              : state.currentChatId;

          return {
            chats: newChats,
            messagesByChat: newMessagesByChat,
            currentChatId: newCurrentChatId,
            currentMessages: state.currentChatId === chatId ? [] : state.currentMessages,
          };
        });
      } catch (error) {
        console.error('Failed to delete chat:', error);
        throw error;
      }
    },

    loadChatHistory: async (chatId: string) => {
      try {
        const [cachedMessages, serverMessages] = await Promise.all([
          chatHistoryService.loadMessages(chatId).catch(() => []),
          getChatMessages(chatId),
        ]);

        const messageMap = new Map<string, ChatMessage>();

        cachedMessages.forEach((msg) => {
          messageMap.set(msg.id, { ...msg, chatId });
        });

        serverMessages.forEach((msg) => {
          messageMap.set(msg.id, { ...msg, chatId });
        });

        const mergedMessages = Array.from(messageMap.values()).sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );

        set((state) => {
          const newMessagesByChat = {
            ...state.messagesByChat,
            [chatId]: mergedMessages,
          };
          const isCurrentChat = state.currentChatId === chatId;
          return {
            messagesByChat: newMessagesByChat,
            currentMessages: isCurrentChat ? mergedMessages : state.currentMessages,
          };
        });

        await chatHistoryService.saveMessages(chatId, mergedMessages);
      } catch (error) {
        console.error('Failed to load chat history:', error);
        throw error;
      }
    },

    sendMessage: async (text: string, chatId?: string) => {
      const state = get();
      const projectId = useCanvasStore.getState().currentProjectId;
      const finalChatId = chatId || state.currentChatId;

      if (!finalChatId) {
        const newChatId = get().createChat(projectId);
        set({ currentChatId: newChatId });
        return get().sendMessage(text, newChatId);
      }

      const messageId = generateUUID();
      const userMessage: ChatMessage = {
        id: messageId,
        chatId: finalChatId,
        type: 'user',
        content: {
          content: {
            event: 'text',
            eventData: text,
          },
        },
        timestamp: new Date().toISOString(),
        status: 'sending',
      };

      set((state) => {
        const newMessages = [...(state.messagesByChat[finalChatId] || []), userMessage];
        return {
          messagesByChat: {
            ...state.messagesByChat,
            [finalChatId]: newMessages,
          },
          currentMessageId: messageId,
          currentMessages: state.currentChatId === finalChatId ? newMessages : state.currentMessages,
        };
      });

      const aiMessageId = generateUUID();
      const aiMessage: ChatMessage = {
        id: aiMessageId,
        chatId: finalChatId,
        type: 'assistant',
        content: {
          content: {
            event: 'text',
            eventData: '',
          },
        },
        timestamp: new Date().toISOString(),
        status: 'sending',
      };

      set((state) => {
        const newMessages = [...(state.messagesByChat[finalChatId] || []), aiMessage];
        return {
          messagesByChat: {
            ...state.messagesByChat,
            [finalChatId]: newMessages,
          },
          currentMessageId: aiMessageId,
          currentMessages: state.currentChatId === finalChatId ? newMessages : state.currentMessages,
        };
      });

      const clientMessage = chatMessageService.buildClientMessage('start', finalChatId, projectId, {
        messages: [
          {
            role: 'user',
            contents: [
              {
                type: 'text',
                text,
                text_source: 'input',
              },
            ],
          },
        ],
      });

      try {
        chatWsService.send(clientMessage);
        set((state) => ({
          messagesByChat: {
            ...state.messagesByChat,
            [finalChatId]: state.messagesByChat[finalChatId].map((msg) =>
              msg.id === userMessage.id ? { ...msg, status: 'sent' } : msg
            ),
          },
        }));
      } catch (error) {
        console.error('Failed to send message:', error);
        set((state) => ({
          messagesByChat: {
            ...state.messagesByChat,
            [finalChatId]: state.messagesByChat[finalChatId].map((msg) =>
              msg.id === userMessage.id || msg.id === aiMessageId
                ? { ...msg, status: 'error' }
                : msg
            ),
          },
        }));
      }
    },

    updateMessage: (messageId: string, updates: Partial<ChatMessage>) => {
      set((state) => {
        const newMessagesByChat: Record<string, ChatMessage[]> = {};

        Object.keys(state.messagesByChat).forEach((chatId) => {
          newMessagesByChat[chatId] = state.messagesByChat[chatId].map((msg) =>
            msg.id === messageId ? { ...msg, ...updates } : msg
          );
        });

        return {
          messagesByChat: newMessagesByChat,
          currentMessages: state.currentChatId
            ? newMessagesByChat[state.currentChatId] || []
            : state.currentMessages,
        };
      });
    },

    appendMessageDelta: (messageId: string, delta: string) => {
      set((state) => {
        const newMessagesByChat: Record<string, ChatMessage[]> = {};

        Object.keys(state.messagesByChat).forEach((chatId) => {
          newMessagesByChat[chatId] = state.messagesByChat[chatId].map((msg) => {
            if (msg.id === messageId) {
              // 更新 content 对象的 eventData（仅用于 text 事件）
              const currentContent = msg.content.content;
              if (currentContent && currentContent.event === 'text') {
                const currentEventData = typeof currentContent.eventData === 'string' 
                  ? currentContent.eventData 
                  : '';
                const updatedContent = {
                  ...currentContent,
                  eventData: currentEventData + delta,
                };

                return {
                  ...msg,
                  content: {
                    ...msg.content,
                    content: updatedContent,
                    text: currentEventData + delta, // 同时更新 text 字段用于预览
                  },
                  status: 'sending' as const,
                };
              }
            }
            return msg;
          });
        });

        return {
          messagesByChat: newMessagesByChat,
          currentMessages: state.currentChatId
            ? newMessagesByChat[state.currentChatId] || []
            : state.currentMessages,
        };
      });
    },

    connectWebSocket: () => {
      const state = get();

      if (wsMessageHandler) {
        chatWsService.off('message', wsMessageHandler);
      }

      wsMessageHandler = (data: unknown) => {
        const message = data as any;
        const currentMessageId = get().currentMessageId;
        const currentChatId = get().currentChatId;

        if (!currentChatId) return;

        // 处理 create_chat_status：创建 assistant 消息
        if (message.data.type === 'create_chat_status') {
          const msgId = message.data.msg_id;
          if (msgId && !get().messagesByChat[currentChatId]?.find(msg => msg.id === msgId)) {
            // 转换 send_timestamp (毫秒时间戳字符串) 为 ISO 格式
            let timestamp = new Date().toISOString();
            if (message.send_timestamp) {
              const ts = typeof message.send_timestamp === 'string' 
                ? parseInt(message.send_timestamp, 10) 
                : message.send_timestamp;
              if (!isNaN(ts)) {
                timestamp = new Date(ts).toISOString();
              }
            }

            const aiMessage: ChatMessage = {
              id: msgId,
              chatId: currentChatId,
              type: 'assistant',
              content: {
                content: {
                  event: 'text',
                  eventData: '',
                },
              },
              timestamp,
              status: 'sending',
            };

            set((state) => {
              const newMessages = [...(state.messagesByChat[currentChatId] || []), aiMessage];
              return {
                messagesByChat: { ...state.messagesByChat, [currentChatId]: newMessages },
                currentMessageId: msgId,
                currentMessages: state.currentChatId === currentChatId ? newMessages : state.currentMessages,
              };
            });

            const ackMessage = chatMessageService.buildClientMessage('ack', currentChatId, useCanvasStore.getState().currentProjectId, { msg_id: msgId });
            chatWsService.send(ackMessage);
          }
          return;
        }

        // 处理 thread_start：发送 ack
        if (message.data.type === 'thread_start' || message.data.type === 'chat_start') {
          const ackMessage = chatMessageService.buildClientMessage('ack', currentChatId, useCanvasStore.getState().currentProjectId, { msg_id: message.data.msg_id });
          chatWsService.send(ackMessage);
          return;
        }

        if (!currentMessageId) return;

        // 处理消息，更新 content 状态
        const result = chatMessageService.handleMessage(message, currentMessageId, currentChatId);

        // 处理 content_block_start：创建或更新 content 对象
        if (message.data.type === 'content_block_start') {
          const content = chatMessageService.getMessageContent(currentMessageId);
          const artifacts = chatMessageService.getArtifacts(currentMessageId);
          const questions = chatMessageService.getQuestions(currentMessageId);

          if (content) {
            const msgData = message.data.data;
            const isDisplay = msgData?.isDisplay;

            // 确定消息类型
            let messageType: 'assistant' | 'tool_use' = 'assistant';
            let toolCallId: string | undefined;
            let toolName: string | undefined;

            if (content.event === 'makePlan' || content.event === 'generateImage' || content.event === 'handoff') {
              messageType = 'tool_use';
              if (content.event === 'makePlan') {
                toolName = 'make_plan';
              } else if (content.event === 'generateImage') {
                toolName = 'generate_image_seedream_v4';
              } else if (content.event === 'handoff') {
                toolName = 'handoff';
              }
              toolCallId = currentMessageId;
            }

            // 提取 text 字段（仅 assistant 消息）
            const text = content.event === 'text' && typeof content.eventData === 'string' 
              ? content.eventData 
              : undefined;

            get().updateMessage(currentMessageId, {
              type: messageType,
              text,
              content: {
                content,
                artifacts: artifacts.length > 0 ? artifacts : undefined,
                questions: questions.length > 0 ? questions : undefined,
              },
              toolCallId,
              toolName,
              isDisplay: content.event === 'handoff' ? isDisplay : undefined,
              status: 'sending',
            });
          }
        }

        // 处理 content_block_delta：流式更新 text 事件的 eventData
        if (message.data.type === 'content_block_delta' && result.delta) {
          get().appendMessageDelta(currentMessageId, result.delta);
        }

        // 处理 content_block_stop：标记完成
        if (message.data.type === 'content_block_stop') {
          const content = chatMessageService.getMessageContent(currentMessageId);
          if (content && content.event === 'text') {
            get().updateMessage(currentMessageId, {
              status: 'sending',
            });
          }
        }

        // 处理 chat_end / thread_end：完成消息
        if (message.data.type === 'chat_end' || message.data.type === 'thread_end') {
          const content = chatMessageService.getMessageContent(currentMessageId);
          const artifacts = chatMessageService.getArtifacts(currentMessageId);
          const questions = chatMessageService.getQuestions(currentMessageId);

          if (content) {
            const text = content.event === 'text' && typeof content.eventData === 'string' 
              ? content.eventData 
              : undefined;

            get().updateMessage(currentMessageId, {
              text,
              content: {
                content,
                artifacts: artifacts.length > 0 ? artifacts : undefined,
                questions: questions.length > 0 ? questions : undefined,
              },
              status: 'complete',
            });
          }

          chatMessageService.clearContentBlocks(currentMessageId);
          set({ currentMessageId: null });
        }
      };

      chatWsService.on('message', wsMessageHandler);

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

      chatWsService.on('close', () => {
        set({
          wsState: {
            ...state.wsState,
            connected: false,
            connecting: false,
          },
        });
      });

      chatWsService.on('error', (error: any) => {
        set({
          wsState: {
            ...state.wsState,
            error: error.message || 'WebSocket error',
            connected: false,
            connecting: false,
          },
        });
      });

      set({
        wsState: {
          ...state.wsState,
          connecting: true,
        },
      });

      chatWsService.connect();
    },

    disconnectWebSocket: () => {
      if (wsMessageHandler) {
        chatWsService.off('message', wsMessageHandler);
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
      chatWsService.send(data as any);
    },

    loadChatList: async (projectId: string, page: number = 1, pageSize: number = 100) => {
      try {
        const response = await getChatList(projectId, page, pageSize);
        console.log('Chat list response:', response);

        set({
          chats: response.chats,
          chatListPage: response.page,
          chatListTotal: response.total,
          chatListHasMore: response.hasMore,
        });

        for (const chat of response.chats) {
          await chatHistoryService.saveThread(chat);
        }
      } catch (error) {
        console.error('Failed to load chat list:', error);
        throw error;
      }
    },

    loadLastChat: async (projectId: string) => {
      try {
        const chatListResponse = await getChatList(projectId, 1, 1);
        if (chatListResponse.chats && chatListResponse.chats.length > 0) {
          return chatListResponse.chats[0].id;
        }
        return null;
      } catch (error) {
        console.error('Failed to load last chat:', error);
        throw error;
      }
    },

    initializeChats: async (projectId: string) => {
      try {
        const chatListResponse = await getChatList(projectId, 1, 100);
        console.log('Initialize chat list response:', chatListResponse);

        set({
          chats: chatListResponse.chats,
          chatListPage: chatListResponse.page,
          chatListTotal: chatListResponse.total,
          chatListHasMore: chatListResponse.hasMore,
        });

        for (const chat of chatListResponse.chats) {
          await chatHistoryService.saveThread(chat);
        }

        if (chatListResponse.chats && chatListResponse.chats.length > 0) {
          const firstChatId = chatListResponse.chats[0].id;
          get().switchChat(firstChatId);
          await get().loadChatHistory(firstChatId);
        }
      } catch (error) {
        console.error('Failed to initialize chats:', error);
        throw error;
      }
    },

    loadMoreChats: async (projectId: string) => {
      const state = get();
      if (!state.chatListHasMore) {
        return;
      }

      try {
        const response = await getChatList(
          projectId,
          state.chatListPage + 1,
          100
        );

        set({
          chats: [...state.chats, ...response.chats],
          chatListPage: response.page,
          chatListTotal: response.total,
          chatListHasMore: response.hasMore,
        });

        for (const chat of response.chats) {
          await chatHistoryService.saveThread(chat);
        }
      } catch (error) {
        console.error('Failed to load more chats:', error);
        throw error;
      }
    },
  };
});

