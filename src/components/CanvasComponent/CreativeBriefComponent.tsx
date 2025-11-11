import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, CreativeBriefContent } from '../../types/canvas';
import './CreativeBriefComponent.css';

interface CreativeBriefComponentProps {
  component: Component;
}

const CreativeBriefComponent: React.FC<CreativeBriefComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as CreativeBriefContent;
  const [isExpanded, setIsExpanded] = useState(false); // 默认收起
  // 默认使用 targetLanguage (英文)
  const [useTargetLanguage, setUseTargetLanguage] = useState(true);
  const isUserInputRef = useRef(false); // 标记是否是用户输入导致的更新
  const lastContentRef = useRef<CreativeBriefContent>(content);

  // 使用 Map 统一管理所有可编辑字段的 ref
  const fieldRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;
  const isLoading = component.metadata?.isLoading || false;

  // 获取字段 ref 的回调函数
  const getFieldRef = (fieldName: string) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        fieldRefsMap.current.set(fieldName, el);
      } else {
        fieldRefsMap.current.delete(fieldName);
      }
    };
  };

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const contentChanged = JSON.stringify(content) !== JSON.stringify(lastContentRef.current);

    if (contentChanged && !isUserInputRef.current) {
      // 获取当前口播词文本
      const voiceoverText = useTargetLanguage
        ? content.voiceoverScript.targetLanguageText
        : content.voiceoverScript.defaultLanguageText;

      // 定义字段映射：字段名 -> 期望的文本内容
      const fieldUpdates: Record<string, string> = {
        description: content.description || '',
        voiceover: voiceoverText || '',
      };

      // 遍历所有需要更新的字段
      Object.entries(fieldUpdates).forEach(([fieldName, expectedText]) => {
        const fieldElement = fieldRefsMap.current.get(fieldName);

        if (fieldElement && fieldElement.textContent !== expectedText) {
          const isActive = document.activeElement === fieldElement;
          const selection = window.getSelection();
          let savedRange: Range | null = null;

          // 如果当前元素是焦点，保存光标位置
          if (isActive && selection && selection.rangeCount > 0) {
            savedRange = selection.getRangeAt(0).cloneRange();
          }

          // 更新文本内容
          fieldElement.textContent = expectedText;

          // 恢复光标位置
          if (isActive && savedRange && fieldElement.contains(savedRange.startContainer)) {
            try {
              selection?.removeAllRanges();
              selection?.addRange(savedRange);
            } catch (e) {
              // 如果恢复失败，将光标移到末尾
              const newRange = document.createRange();
              newRange.selectNodeContents(fieldElement);
              newRange.collapse(false);
              selection?.removeAllRanges();
              selection?.addRange(newRange);
            }
          }
        }
      });
    }

    lastContentRef.current = content;
    isUserInputRef.current = false; // 重置标记
  }, [content, useTargetLanguage]);

  // 处理语言切换（单独的 effect，因为切换语言时 content 本身不变）
  useEffect(() => {
    const voiceoverText = useTargetLanguage
      ? content.voiceoverScript.targetLanguageText
      : content.voiceoverScript.defaultLanguageText;

    const voiceoverElement = fieldRefsMap.current.get('voiceover');

    // 如果口播词元素存在且内容不同，更新它
    if (voiceoverElement && voiceoverElement.textContent !== voiceoverText) {
      const isActive = document.activeElement === voiceoverElement;
      const selection = window.getSelection();
      let savedRange: Range | null = null;

      // 如果当前元素是焦点，保存光标位置
      if (isActive && selection && selection.rangeCount > 0) {
        savedRange = selection.getRangeAt(0).cloneRange();
      }

      // 更新文本内容
      voiceoverElement.textContent = voiceoverText || '';

      // 恢复光标位置
      if (isActive && savedRange && voiceoverElement.contains(savedRange.startContainer)) {
        try {
          selection?.removeAllRanges();
          selection?.addRange(savedRange);
        } catch (e) {
          // 如果恢复失败，将光标移到末尾
          const newRange = document.createRange();
          newRange.selectNodeContents(voiceoverElement);
          newRange.collapse(false);
          selection?.removeAllRanges();
          selection?.addRange(newRange);
        }
      }
    }
  }, [useTargetLanguage, content.voiceoverScript, isExpanded]); // 依赖语言切换和口播词内容

  // 初始化 ref 内容（仅在元素首次渲染且为空时设置）
  useEffect(() => {
    // 获取当前口播词文本
    const voiceoverText = useTargetLanguage
      ? content.voiceoverScript.targetLanguageText
      : content.voiceoverScript.defaultLanguageText;

    // 定义字段初始值
    const fieldInitialValues: Record<string, string> = {
      description: content.description || '',
      voiceover: voiceoverText || '',
    };

    // 初始化所有字段（仅当字段为空时）
    Object.entries(fieldInitialValues).forEach(([fieldName, initialValue]) => {
      const fieldElement = fieldRefsMap.current.get(fieldName);

      // 只在元素为空时设置初始值
      if (fieldElement && !fieldElement.textContent) {
        fieldElement.textContent = initialValue;
      }
    });
  }, [content.description, content.voiceoverScript, useTargetLanguage, isExpanded]); // 添加 isExpanded 依赖，确保展开时初始化

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  const handleToggleLanguage = () => {
    setUseTargetLanguage(!useTargetLanguage);
  };

  const handleDescriptionChange = (value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    updateComponent(component.id, {
      content: {
        ...content,
        description: value,
      },
    }, true); // skipHistory = true，编辑时不保存历史
  };

  const handleVoiceoverChange = (value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    const key = useTargetLanguage ? 'targetLanguageText' : 'defaultLanguageText';
    updateComponent(component.id, {
      content: {
        ...content,
        voiceoverScript: {
          ...content.voiceoverScript,
          [key]: value,
        },
      },
    }, true); // skipHistory = true，编辑时不保存历史
  };

  // 进入编辑模式
  const handleFocus = () => {
    if (!isComponentEditing) {
      setEditMode('editing', component.id);
    }
  };

  // 退出编辑模式（使用延迟判断是否真的退出编辑）
  const handleBlur = (e: React.FocusEvent) => {
    // 保存 currentTarget 的引用，因为在 setTimeout 中 e.currentTarget 会变为 null
    const currentTarget = e.currentTarget;

    // 延迟检查，如果焦点移到了同一组件内的其他可编辑字段，则不退出编辑模式
    setTimeout(() => {
      const activeElement = document.activeElement as HTMLElement;
      // 检查焦点是否还在当前组件内的可编辑字段上
      const isStillInComponent = activeElement && currentTarget && (
        activeElement.closest('.creative-brief-container') === currentTarget.closest('.creative-brief-container') &&
        (activeElement.contentEditable === 'true' || activeElement.contentEditable === '')
      );

      if (!isStillInComponent) {
        setEditMode('idle');
        // setEditMode 已经会保存历史记录，这里不需要重复保存
      }
    }, 0);
  };

  return (
    <div className={`creative-brief-container ${isLoading ? 'loading' : ''}`}>
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">正在生成创意简报...</div>
        </div>
      )}

      {/* 标题 */}
      <div className="creative-brief-header">
        <h3 className="creative-brief-title">
          {component.metadata?.title || '创意简报'}
        </h3>
      </div>

      {/* Story Summary 区域（绿色卡片） - 使用 description */}
      <div className="story-summary-card">
        <div className="story-summary-header">
          <div className="story-summary-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2"/>
              <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </div>
          <div
            ref={getFieldRef('description')}
            className="story-summary-content"
            contentEditable={!isLoading}
            tabIndex={isLoading ? -1 : 0}
            suppressContentEditableWarning
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onInput={(e) => {
              const value = e.currentTarget.textContent || '';
              handleDescriptionChange(value);
            }}
          ></div>
        </div>
      </div>

      {/* 口播词区域 - voiceoverScript 支持多语言 */}
      {isExpanded && (
        <div className="voiceover-section">
          <div
            ref={getFieldRef('voiceover')}
            className="voiceover-content"
            contentEditable={!isLoading}
            tabIndex={isLoading ? -1 : 0}
            suppressContentEditableWarning
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onInput={(e) => {
              const value = e.currentTarget.textContent || '';
              handleVoiceoverChange(value);
            }}
          ></div>
        </div>
      )}

      {/* 底部操作栏 */}
      <div className="creative-brief-actions">
        <button
          className="action-btn"
          onClick={handleToggleExpand}
          title={isExpanded ? '收起' : '展开'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            {isExpanded ? (
              <path d="M18 15l-6-6-6 6" stroke="currentColor" strokeWidth="2"/>
            ) : (
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2"/>
            )}
          </svg>
        </button>
        <button
          className="action-btn"
          onClick={handleToggleLanguage}
          title={useTargetLanguage ? '切换到默认语言' : '切换到目标语言'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M5 8h14M5 8a2 2 0 1 1 0-4h14a2 2 0 1 1 0 4M5 8v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" stroke="currentColor" strokeWidth="2"/>
            <path d="M9 16l3-8 3 8" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>
        {/* <button className="action-btn" title="下载">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>
        <button className="action-btn" title="评论">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button> */}
      </div>
    </div>
  );
};

export default CreativeBriefComponent;

