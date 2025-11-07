import { create } from 'zustand';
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
  chats: ;
  currentChatId: string | null;
  messagesByChat: ;
  chatListPage: number;
  chatListTotal: number;
  chatListHasMore: boolean;
  wsState: ;
  currentMessageId: string | null;
  currentMessages: ;

  createChat: (projectId: string) => string;
  switchChat: (chatId: string) => void;
  deleteChat: (chatId: string, projectId: string) => Promise<void>;
  loadChatHistory: (chatId: string) => Promise<void>;
  sendMessage: (text: string, chatId?: string) => Promise<void>;
  updateMessage: (messageId: string, updates: Partial<>) => void;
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
      
    },

    createChat: (projectId: string) => {
      
    },

    switchChat: (chatId: string) => {
      
    },

    deleteChat: async (chatId: string, projectId: string) => {
      
    },

    loadChatHistory: async (chatId: string) => {
      
    },

    sendMessage: async (text: string, chatId?: string) => {
      
    },

    updateMessage: (messageId: string, updates: Partial<>) => {
      
    },

    appendMessageDelta: (messageId: string, delta: string) => {
      
    },

    connectWebSocket: () => {
      
    },

    disconnectWebSocket: () => {
      
    },

    sendWebSocketMessage: (data: unknown) => {

    },

    loadChatList: async (projectId: string, page: number = 1, pageSize: number = 100) => {
      
    },

    loadLastChat: async (projectId: string) => {
      
    },

    initializeChats: async (projectId: string) => {
      
    },

    loadMoreChats: async (projectId: string) => {
      
    },
  };
});

