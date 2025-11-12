import { create } from 'zustand';
import { Project } from '../types/project';
import * as api from '../services/api';

interface ProjectStore {
  // 数据
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;

  // 操作
  fetchProjects: () => Promise<void>;
  fetchProject: (projectId: string) => Promise<void>;
  createProject: (title: string, description?: string) => Promise<Project>;
  updateProject: (projectId: string, title?: string, description?: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  setCurrentProject: (project: Project | null) => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  // 初始状态
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,

  // 获取项目列表
  fetchProjects: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.getProjectList(1, 100);
      set({ projects: response.data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // 获取项目详情
  fetchProject: async (projectId: string) => {
    set({ isLoading: true, error: null });
    try {
      const project = await api.getProject(projectId);
      set({ currentProject: project, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch project:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // 创建项目
  createProject: async (title: string, description?: string) => {
    set({ isLoading: true, error: null });
    try {
      const newProject = await api.createProject({ title, description });
      set((state) => ({
        projects: [newProject, ...state.projects],
        isLoading: false,
      }));
      return newProject;
    } catch (error) {
      console.error('Failed to create project:', error);
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  // 更新项目
  updateProject: async (projectId: string, title?: string, description?: string) => {
    set({ isLoading: true, error: null });
    try {
      const updatedProject = await api.updateProject(projectId, { title, description });
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === projectId ? updatedProject : p
        ),
        currentProject:
          state.currentProject?.id === projectId
            ? updatedProject
            : state.currentProject,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to update project:', error);
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  // 删除项目
  deleteProject: async (projectId: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.deleteProject(projectId);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== projectId),
        currentProject:
          state.currentProject?.id === projectId ? null : state.currentProject,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Failed to delete project:', error);
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  // 设置当前项目
  setCurrentProject: (project: Project | null) => {
    set({ currentProject: project });
  },
}));
