// 项目类型定义
export interface Project {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  thumbnail?: string; // 项目缩略图
  description?: string; // 项目描述
}

// 项目列表响应
export interface ProjectListResponse {
  page: number;
  total: number;
  pageSize: number;
  data: Project[];
}

// 创建项目请求
export interface CreateProjectRequest {
  title: string;
  description?: string;
}

// 更新项目请求
export interface UpdateProjectRequest {
  title?: string;
  description?: string;
  thumbnail?: string;
}
