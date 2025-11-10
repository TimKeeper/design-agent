import React from 'react';
import { AttachedFile } from '../hooks/useFileUpload';

interface FileAttachmentProps {
  attachedFiles: AttachedFile[];
  onRemoveFile: (fileId: string) => void;
}

/**
 * 文件附件预览组件
 * 显示已附加的文件（图片、视频、文档）并支持删除
 */
const FileAttachment: React.FC<FileAttachmentProps> = ({ attachedFiles, onRemoveFile }) => {
  if (attachedFiles.length === 0) {
    return null;
  }

  return (
    <div className="agent-attached-files">
      {attachedFiles.map((fileItem) => (
        <div key={fileItem.id} className="agent-attached-file-item">
          {/* 图片预览 */}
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
                onClick={() => onRemoveFile(fileItem.id)}
                title="删除"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24">
                  <path fill="#fff" d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          )}

          {/* 视频预览 */}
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
                onClick={() => onRemoveFile(fileItem.id)}
                title="删除"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24">
                  <path fill="#fff" d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          )}

          {/* 文档预览 */}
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
                onClick={() => onRemoveFile(fileItem.id)}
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
  );
};

export default FileAttachment;
