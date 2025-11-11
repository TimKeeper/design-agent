import { CanvasData } from '../types/canvas';

// Mock 数据存储（模拟服务端存储）
const mockStorage: Map<string, CanvasData> = new Map();

// 模拟网络延迟
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Mock API - 获取画布数据
 */
export const mockGetCanvasData = async (projectId: string = 'default'): Promise<CanvasData> => {
  await delay(300); // 模拟网络延迟
  
  const data = mockStorage.get(projectId);
  if (data) {
    return data;
  }
  
  // 如果没有数据，返回空数据
  return {
    version: '1.0.0',
    components: [],
    canvas: {
      zoom: 1,
      pan: { x: 0, y: 0 },
    },
  };
};

/**
 * Mock API - 保存画布数据
 */
export const mockSaveCanvasData = async (data: CanvasData, projectId: string = 'default'): Promise<void> => {
  await delay(200); // 模拟网络延迟
  
  mockStorage.set(projectId, data);
};

/**
 * Mock API - 更新画布数据
 */
export const mockUpdateCanvasData = async (data: CanvasData, projectId: string = 'default'): Promise<void> => {
  await delay(200); // 模拟网络延迟
  
  mockStorage.set(projectId, data);
};

/**
 * Mock API - 删除画布数据
 */
export const mockDeleteCanvasData = async (projectId: string = 'default'): Promise<void> => {
  await delay(200); // 模拟网络延迟
  
  mockStorage.delete(projectId);
};

/**
 * Mock API - 获取所有项目列表
 */
export const mockGetAllProjects = async (): Promise<string[]> => {
  await delay(200);
  return Array.from(mockStorage.keys());
};

/**
 * 清除所有 mock 数据（用于测试）
 */
export const mockClearAll = (): void => {
  mockStorage.clear();
};

/**
 * Mock API - 上传图片到对象存储
 * 模拟将本地图片上传到服务端，返回图片URL
 */
export const mockUploadImage = async (file: File): Promise<string> => {
  // 模拟上传延迟
  await delay(500);
  
  // 模拟对象存储：生成模拟的对象存储 URL
  // 在实际项目中，这里应该调用真实的对象存储服务（如 AWS S3, 阿里云 OSS 等）
  // 并返回真实的图片URL
  
  return new Promise((resolve, reject) => {
    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      reject(new Error('Invalid file type. Only image files are allowed.'));
      return;
    }
    
    // 生成模拟的对象存储 URL
    const fileExtension = file.name.split('.').pop() || 'jpg';
    const mockUrl = `https://mock-storage.example.com/images/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
    
    // 模拟上传延迟后返回 URL
    setTimeout(() => {
      resolve(mockUrl);
    }, 300);
  });
};

/**
 * Mock API - 上传图片（返回 base64，用于本地预览）
 * 如果不需要真实上传，可以使用此方法获取 base64 字符串
 */
export const mockUploadImageAsBase64 = async (file: File): Promise<string> => {
  await delay(300);
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = () => {
      const base64 = reader.result as string;
      resolve(base64);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
};

/**
 * Mock API - 上传视频到对象存储
 * 模拟将本地视频上传到服务端，返回视频URL
 */
export const mockUploadVideo = async (file: File): Promise<string> => {
  // 模拟上传延迟（视频通常比图片大，所以延迟更长）
  await delay(800);
  
  // 模拟对象存储：生成模拟的对象存储 URL
  // 在实际项目中，这里应该调用真实的对象存储服务（如 AWS S3, 阿里云 OSS 等）
  // 并返回真实的视频URL
  
  return new Promise((resolve, reject) => {
    // 验证文件类型
    if (!file.type.startsWith('video/')) {
      reject(new Error('Invalid file type. Only video files are allowed.'));
      return;
    }
    
    // 生成模拟的对象存储 URL
    const fileExtension = file.name.split('.').pop() || 'mp4';
    const mockUrl = `https://mock-storage.example.com/videos/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
    
    // 模拟上传延迟后返回 URL
    setTimeout(() => {
      resolve(mockUrl);
    }, 500);
  });
};

