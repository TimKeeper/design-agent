import { CanvasData } from '../types';
import {
  UnifiedMessage,
  ChatListResponse,
} from '../types/chat';
import * as mockApi from './mockApi';
import { httpClient } from './httpClient';
import { chatHistoryMock1, chatHistoryMock2 } from '../mocks/chatMessageMock';
import { chatListMock } from '../mocks/chatListMock';

interface ImportMetaEnv {
  VITE_USE_MOCK?: string;
}

const USE_MOCK = ((import.meta as { env?: ImportMetaEnv }).env?.VITE_USE_MOCK ?? 'true') !== 'false';

/**
 * 获取画布数据
 */
export const getCanvasData = async (projectId?: string): Promise<CanvasData> => {
  if (USE_MOCK) {
    return mockApi.mockGetCanvasData(projectId);
  }
  
  try {
    return await httpClient.post<CanvasData>('/api/canvas/getCanvasData', {
      projectId: projectId || 'default',
    });
  } catch (error) {
    console.error('Failed to get canvas data:', error);
    // 失败时返回空数据
    return {
      version: '1.0.0',
      components: [],
      canvas: {
        zoom: 1,
        pan: { x: 0, y: 0 },
      },
    };
  }
};

/**
 * 保存画布数据
 */
export const saveCanvasData = async (data: CanvasData, projectId?: string): Promise<void> => {
  if (USE_MOCK) {
    return mockApi.mockSaveCanvasData(data, projectId);
  }
  
  try {
    await httpClient.post<void>('/api/canvas/saveCanvasData', {
      projectId: projectId || 'default',
      data,
    });
  } catch (error) {
    console.error('Failed to save canvas data:', error);
    throw error;
  }
};

/**
 * 更新画布数据（PUT 方法）
 */
export const updateCanvasData = async (data: CanvasData, projectId?: string): Promise<void> => {
  if (USE_MOCK) {
    return mockApi.mockUpdateCanvasData(data, projectId);
  }
  
  try {
    await httpClient.post<void>('/api/canvas/updateCanvasData', {
      projectId: projectId || 'default',
      data,
    });
  } catch (error) {
    console.error('Failed to update canvas data:', error);
    throw error;
  }
};

/**
 * 删除画布数据
 */
export const deleteCanvasData = async (projectId?: string): Promise<void> => {
  if (USE_MOCK) {
    return mockApi.mockDeleteCanvasData(projectId);
  }
  
  try {
    await httpClient.post<void>('/api/canvas/deleteCanvasData', {
      projectId: projectId || 'default',
    });
  } catch (error) {
    console.error('Failed to delete canvas data:', error);
    throw error;
  }
};

// ==================== Agent API ====================

function getMockChatMessages(chatId: string): UnifiedMessage[] {
  // 直接返回 UnifiedMessage 格式的 mock 数据
  if (chatId === 'chat-001') {
    return chatHistoryMock1.map(msg => ({
      ...msg,
      metadata: {
        ...msg.metadata,
        chatId,
      },
    }));
  } else if (chatId === 'chat-002') {
    return chatHistoryMock2.map(msg => ({
      ...msg,
      metadata: {
        ...msg.metadata,
        chatId,
      },
    }));
  }

  return [];
}

function getMockChatList(): ChatListResponse {
  return chatListMock;
}

/**
 * 获取会话消息（返回 UnifiedMessage 格式）
 */
export const getChatMessages = async (chatId: string): Promise<UnifiedMessage[]> => {
  if (USE_MOCK) {
    return getMockChatMessages(chatId);
  }

  try {
    const data = await httpClient.post<UnifiedMessage[]>('/api/canvas/agent/chatMessage', {
      chatId,
    });
    
    if (!data || !Array.isArray(data)) {
      return [];
    }
    
    return data;
  } catch (error) {
    console.error('Failed to load chat messages:', error);
    throw error;
  }
};

/**
 * 获取会话列表
 */
export const getChatList = async (
  projectId: string,
  page: number = 1,
  pageSize: number = 100
): Promise<ChatListResponse> => {
  if (USE_MOCK) {
    return getMockChatList();
  }

  try {
    const data = await httpClient.post<ChatListResponse>('/api/canvas/agent/chatList', {
      projectId,
      page,
      pageSize,
    });
    return data;
  } catch (error) {
    console.error('Failed to load chat list:', error);
    throw error;
  }
};

/**
 * 删除会话
 */
export const deleteChat = async (chatId: string, projectId: string): Promise<void> => {
  if (USE_MOCK) {
    return Promise.resolve();
  }

  try {
    await httpClient.post<boolean>('/api/canvas/agent/deleteChat', {
      projectId,
      chatId,
    });
  } catch (error) {
    console.error('Failed to delete chat:', error);
    throw error;
  }
};

