import React, { useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AttachedFile } from '../hooks/useFileUpload';
import FileAttachment from './FileAttachment';

interface ChatInputProps {
  prompt: string;
  attachedFiles: AttachedFile[];
  processing: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onPromptChange: (value: string) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onFileSelect: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (fileId: string) => void;
}

/**
 * 聊天输入组件
 * 包含文件预览、输入框和操作按钮
 */
const ChatInput: React.FC<ChatInputProps> = ({
  prompt,
  attachedFiles,
  processing,
  fileInputRef,
  onPromptChange,
  onGenerate,
  onCancel,
  onFileSelect,
  onFileChange,
  onRemoveFile,
}) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLDivElement>(null);

  // 同步 prompt 到 contentEditable
  useEffect(() => {
    if (inputRef.current && inputRef.current.textContent !== prompt) {
      inputRef.current.textContent = prompt;
    }
  }, [prompt]);

  const handleInputChange = () => {
    if (inputRef.current) {
      onPromptChange(inputRef.current.textContent || '');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onGenerate();
    }
  };

  return (
    <div id="agent-chat-footer" className="agent-chat-footer">
      {/* 文件预览区域 */}
      <FileAttachment attachedFiles={attachedFiles} onRemoveFile={onRemoveFile} />

      {/* 输入区域 */}
      <div className="agent-input-container">
        <div className="agent-input-wrapper">
          <div
            ref={inputRef}
            className="agent-input-editor"
            contentEditable
            onInput={handleInputChange}
            onKeyDown={handleInputKeyDown}
            data-placeholder={t('aiAgent.inputPlaceholder')}
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,.pdf,.doc,.docx,.txt"
          onChange={onFileChange}
          style={{ display: 'none' }}
        />
        <div className="agent-input-actions">
          <div className="agent-input-menus">
            <button
              className="agent-menu-btn"
              title={t('aiAgent.addFile')}
              onClick={onFileSelect}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                <path fill="#000" d="M12.6 1a.4.4 0 0 1 .4.4v9.605h9.6a.4.4 0 0 1 .4.4v1.2a.4.4 0 0 1-.4.4H13V22.6a.4.4 0 0 1-.4.4h-1.2a.4.4 0 0 1-.4-.4v-9.595H1.4a.4.4 0 0 1-.4-.4v-1.2c0-.221.18-.4.4-.4H11V1.399c0-.22.18-.399.4-.399z"/>
              </svg>
            </button>
          </div>
          <div className="agent-input-right">
            {processing ? (
              <button
                className="agent-cancel-btn"
                onClick={onCancel}
                title={t('aiAgent.cancel')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                  <path fill="#fff" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
                </svg>
              </button>
            ) : (
              <button
                className="agent-send-btn"
                onClick={onGenerate}
                disabled={!prompt.trim() && attachedFiles.length === 0}
                title={t('aiAgent.send')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24">
                  <path fill="#000" d="M11.293 3.293a1 1 0 0 1 1.414 0l8 8a1 1 0 0 1-1.414 1.414L13 6.414V20a1 1 0 1 1-2 0V6.414l-6.293 6.293a1 1 0 0 1-1.414-1.414z"/>
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInput;
