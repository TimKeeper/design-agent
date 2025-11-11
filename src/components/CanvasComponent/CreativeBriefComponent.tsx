import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, CreativeBriefContent, CreativeBriefLanguageData } from '../../types/canvas';
import './CreativeBriefComponent.css';

interface CreativeBriefComponentProps {
  component: Component;
}

const CreativeBriefComponent: React.FC<CreativeBriefComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as CreativeBriefContent;
  const [isExpanded, setIsExpanded] = useState(false); // 默认收起
  // 默认使用 targetLanguageData
  const [useTargetLanguage, setUseTargetLanguage] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const isUserInputRef = useRef(false); // 标记是否是用户输入导致的更新
  const lastContentRef = useRef<CreativeBriefContent>(content);
  const fieldRefsMap = useRef<Map<string, HTMLDivElement>>(new Map()); // 存储每个字段的 ref

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;
  const isLoading = component.metadata?.isLoading || false;

  // 获取当前显示的语言数据
  const currentData = useTargetLanguage ? content.targetLanguageData : content.defaultLanguageData;

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const contentChanged = JSON.stringify(content) !== JSON.stringify(lastContentRef.current);

    if (contentChanged && !isUserInputRef.current) {
      const fields: Array<keyof CreativeBriefLanguageData> = ['storySummary', 'voiceoverScript'];
      fields.forEach(field => {
        const element = fieldRefsMap.current.get(field);
        if (element) {
          // 如果正在编辑，尝试保留光标位置
          if (isEditing || isComponentEditing) {
            const selection = window.getSelection();
            const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;

            element.textContent = currentData[field] || '';

            // 尝试恢复光标位置
            if (range && element.contains(range.startContainer)) {
              try {
                selection?.removeAllRanges();
                selection?.addRange(range);
              } catch (e) {
                // 如果恢复失败，将光标移到末尾
                const newRange = document.createRange();
                newRange.selectNodeContents(element);
                newRange.collapse(false);
                selection?.removeAllRanges();
                selection?.addRange(newRange);
              }
            }
          } else {
            // 不在编辑模式，直接更新内容
            element.textContent = currentData[field] || '';
          }
        }
      });
    }

    lastContentRef.current = content;
    isUserInputRef.current = false; // 重置标记
  }, [content, isEditing, isComponentEditing, currentData]);

  // 处理语言切换
  useEffect(() => {
    const fields: Array<keyof CreativeBriefLanguageData> = ['storySummary', 'voiceoverScript'];
    fields.forEach(field => {
      const element = fieldRefsMap.current.get(field);
      if (element) {
        element.textContent = currentData[field] || '';
      }
    });
  }, [useTargetLanguage, currentData]);

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  const handleToggleLanguage = () => {
    setUseTargetLanguage(!useTargetLanguage);
  };

  const handleContentChange = (field: keyof CreativeBriefLanguageData, value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    const languageKey = useTargetLanguage ? 'targetLanguageData' : 'defaultLanguageData';
    updateComponent(component.id, {
      content: {
        ...content,
        [languageKey]: {
          ...content[languageKey],
          [field]: value,
        },
      },
    }, true); // skipHistory = true，编辑时不保存历史
  };

  // 获取或创建字段的 ref
  const getFieldRef = (field: keyof CreativeBriefLanguageData): ((el: HTMLDivElement | null) => void) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        fieldRefsMap.current.set(field, el);
        // 初始化内容（仅在为空时）
        if (!el.textContent && currentData[field]) {
          el.textContent = currentData[field] || '';
        }
      } else {
        fieldRefsMap.current.delete(field);
      }
    };
  };

  // 进入编辑模式
  const handleFocus = () => {
    if (!isComponentEditing) {
      setIsEditing(true);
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
        setIsEditing(false);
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
          {currentData.title || '创意简报'}
        </h3>
      </div>

      {/* Story Summary 区域（绿色卡片） */}
      <div className="story-summary-card">
        <div className="story-summary-header">
          <div className="story-summary-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2"/>
              <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </div>
          <span className="story-summary-label">{String(currentData.storySummaryTitle) || ''}</span>
        </div>
        <div
          ref={getFieldRef('storySummary')}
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
            handleContentChange('storySummary', value);
          }}
        />
      </div>

      {/* 口播词区域 */}
      {isExpanded && (
        <div className="voiceover-section">
          <div
            ref={getFieldRef('voiceoverScript')}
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
              handleContentChange('voiceoverScript', value);
            }}
          />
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

