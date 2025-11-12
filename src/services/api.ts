import { CanvasData } from '../types/canvas';
import {
  UnifiedMessage,
  ChatListResponse,
} from '../types/chat';
import {
  Project,
  ProjectListResponse,
  CreateProjectRequest,
  UpdateProjectRequest,
} from '../types/project';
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

/**
 * 上传文件到对象存储
 */
export const uploadFile = async (file: File, type: 'image' | 'video' | 'document'): Promise<string> => {
  if (USE_MOCK) {
    // 使用 mock API
    const { mockUploadImage, mockUploadVideo } = await import('./mockApi');
    if (type === 'image') {
      return mockUploadImage(file);
    } else if (type === 'video') {
      return mockUploadVideo(file);
    } else {
      // 文档类型也使用类似的 mock 逻辑
      return new Promise((resolve) => {
        setTimeout(() => {
          const fileExtension = file.name.split('.').pop() || 'pdf';
          const mockUrl = `https://mock-storage.example.com/documents/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
          resolve(mockUrl);
        }, 500);
      });
    }
  }

  try {
    // 创建 FormData
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    // 使用 httpClient 上传文件，需要特殊处理 multipart/form-data
    const baseURL = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || '';
    const fullUrl = baseURL + '/api/upload/file';
    
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
    const headers: HeadersInit = {
      'Accept-Language': localStorage.getItem('language') || navigator.language || 'zh-CN',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    if (result.code !== 0) {
      throw new Error(result.msg || 'Upload failed');
    }

    return result.data.url || result.data;
  } catch (error) {
    console.error('Failed to upload file:', error);
    throw error;
  }
};

// ==================== Project API ====================

/**
 * 获取项目列表
 */
export const getProjectList = async (
  page: number = 1,
  pageSize: number = 20
): Promise<ProjectListResponse> => {
  if (USE_MOCK) {
    // Mock 数据
    const mockProjects: Project[] = Array.from({ length: 8 }, (_, i) => ({
      id: `project-${i + 1}`,
      title: 'Cozy Fall Living Room Party',
      createdAt: new Date(Date.now() - i * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - i * 3600000).toISOString(),
      thumbnail: '', // 会在组件中使用缩略图
      description: 'A cozy fall themed living room party project',
    }));

    return {
      page,
      total: mockProjects.length,
      pageSize,
      data: mockProjects.slice((page - 1) * pageSize, page * pageSize),
    };
  }

  try {
    return await httpClient.post<ProjectListResponse>('/api/project/list', {
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Failed to get project list:', error);
    throw error;
  }
};

/**
 * 获取项目详情
 */
export const getProject = async (projectId: string): Promise<Project> => {
  if (USE_MOCK) {
    return {
      id: projectId,
      title: 'Cozy Fall Living Room Party',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      description: 'A cozy fall themed living room party project',
    };
  }

  try {
    return await httpClient.post<Project>('/api/project/get', {
      projectId,
    });
  } catch (error) {
    console.error('Failed to get project:', error);
    throw error;
  }
};

/**
 * 创建项目
 */
export const createProject = async (data: CreateProjectRequest): Promise<Project> => {
  if (USE_MOCK) {
    const newProject: Project = {
      id: `project-${Date.now()}`,
      title: data.title,
      description: data.description,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return newProject;
  }

  try {
    return await httpClient.post<Project>('/api/project/create', data);
  } catch (error) {
    console.error('Failed to create project:', error);
    throw error;
  }
};

/**
 * 更新项目
 */
export const updateProject = async (
  projectId: string,
  data: UpdateProjectRequest
): Promise<Project> => {
  if (USE_MOCK) {
    return {
      id: projectId,
      title: data.title || 'Cozy Fall Living Room Party',
      description: data.description,
      thumbnail: data.thumbnail,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  try {
    return await httpClient.post<Project>('/api/project/update', {
      projectId,
      ...data,
    });
  } catch (error) {
    console.error('Failed to update project:', error);
    throw error;
  }
};

/**
 * 删除项目
 */
export const deleteProject = async (projectId: string): Promise<void> => {
  if (USE_MOCK) {
    return Promise.resolve();
  }

  try {
    await httpClient.post<void>('/api/project/delete', {
      projectId,
    });
  } catch (error) {
    console.error('Failed to delete project:', error);
    throw error;
  }
};

