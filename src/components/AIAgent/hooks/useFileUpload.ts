import { useState, useRef, useEffect } from 'react';
import { uploadFile } from '../../../services/api';

export interface AttachedFile {
  id: string;
  file: File;
  url?: string; // 上传后的URL
  type: 'image' | 'video' | 'document';
  preview?: string; // 预览URL（base64或blob）
  uploading?: boolean;
  error?: string;
}

/**
 * 文件上传管理 Hook
 * 负责处理文件选择、上传和删除
 */
export const useFileUpload = () => {
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  /**
   * 处理文件选择
   */
  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  /**
   * 处理文件上传
   */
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

  /**
   * 删除附件
   */
  const handleRemoveFile = (fileId: string) => {
    setAttachedFiles((prev) => {
      const file = prev.find((f) => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== fileId);
    });
  };

  /**
   * 清空所有附件
   */
  const clearFiles = () => {
    attachedFiles.forEach((f) => {
      if (f.preview) {
        URL.revokeObjectURL(f.preview);
      }
    });
    setAttachedFiles([]);
  };

  return {
    attachedFiles,
    fileInputRef,
    handleFileSelect,
    handleFileChange,
    handleRemoveFile,
    clearFiles,
  };
};
