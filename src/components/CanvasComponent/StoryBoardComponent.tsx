import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, StoryBoardContent } from '../../types/canvas';
import { StoryBoardSegment } from '../../types/chat';
import './StoryBoardComponent.css';

interface StoryBoardComponentProps {
  component: Component;
}

const StoryBoardComponent: React.FC<StoryBoardComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as StoryBoardContent;
  const [isExpanded, setIsExpanded] = useState(false); // 默认收起
  const [useTargetLanguage, setUseTargetLanguage] = useState(true);
  const isUserInputRef = useRef(false);
  const lastContentRef = useRef<StoryBoardContent>(content);

  // 使用 Map 统一管理所有可编辑字段的 ref
  const fieldRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;
  const isLoading = component.metadata?.isLoading || false;

  // 计算组件内容区域的最小宽度
  // 公式：左右padding(40px) + 卡片宽度(320px) * n + 间距(12px) * (n - 1)
  const segmentsCount = content.segments.length;
  const minContentWidth = segmentsCount > 0
    ? 40 + 320 * segmentsCount + 12 * (segmentsCount - 1)
    : 0;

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

  // 生成字段名
  const getFieldName = (segmentIndex: number, field: string) => {
    return `segment-${segmentIndex}-${field}`;
  };

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const contentChanged = JSON.stringify(content) !== JSON.stringify(lastContentRef.current);

    if (contentChanged && !isUserInputRef.current) {
      content.segments.forEach((segment, index) => {
        const voiceoverText = useTargetLanguage
          ? segment.voiceover.targetLanguageText
          : segment.voiceover.defaultLanguageText;

        const fieldUpdates: Record<string, string> = {
          [getFieldName(index, 'visuals')]: segment.visuals || '',
          [getFieldName(index, 'voiceover')]: voiceoverText || '',
          [getFieldName(index, 'keyAction')]: segment.keyAction || '',
          [getFieldName(index, 'shooting')]: segment.shooting || '',
          [getFieldName(index, 'sound')]: segment.sound || '',
          [getFieldName(index, 'notes')]: segment.notes || '',
        };

        Object.entries(fieldUpdates).forEach(([fieldName, expectedText]) => {
          const fieldElement = fieldRefsMap.current.get(fieldName);

          if (fieldElement && fieldElement.textContent !== expectedText) {
            const isActive = document.activeElement === fieldElement;
            const selection = window.getSelection();
            let savedRange: Range | null = null;

            if (isActive && selection && selection.rangeCount > 0) {
              savedRange = selection.getRangeAt(0).cloneRange();
            }

            fieldElement.textContent = expectedText;

            if (isActive && savedRange && fieldElement.contains(savedRange.startContainer)) {
              try {
                selection?.removeAllRanges();
                selection?.addRange(savedRange);
              } catch (e) {
                const newRange = document.createRange();
                newRange.selectNodeContents(fieldElement);
                newRange.collapse(false);
                selection?.removeAllRanges();
                selection?.addRange(newRange);
              }
            }
          }
        });
      });
    }

    lastContentRef.current = content;
    isUserInputRef.current = false;
  }, [content, useTargetLanguage]);

  // 处理语言切换
  useEffect(() => {
    content.segments.forEach((segment, index) => {
      const voiceoverText = useTargetLanguage
        ? segment.voiceover.targetLanguageText
        : segment.voiceover.defaultLanguageText;

      const fieldName = getFieldName(index, 'voiceover');
      const voiceoverElement = fieldRefsMap.current.get(fieldName);

      if (voiceoverElement && voiceoverElement.textContent !== voiceoverText) {
        const isActive = document.activeElement === voiceoverElement;
        const selection = window.getSelection();
        let savedRange: Range | null = null;

        if (isActive && selection && selection.rangeCount > 0) {
          savedRange = selection.getRangeAt(0).cloneRange();
        }

        voiceoverElement.textContent = voiceoverText || '';

        if (isActive && savedRange && voiceoverElement.contains(savedRange.startContainer)) {
          try {
            selection?.removeAllRanges();
            selection?.addRange(savedRange);
          } catch (e) {
            const newRange = document.createRange();
            newRange.selectNodeContents(voiceoverElement);
            newRange.collapse(false);
            selection?.removeAllRanges();
            selection?.addRange(newRange);
          }
        }
      }
    });
  }, [useTargetLanguage, content.segments]);

  // 初始化 ref 内容
  useEffect(() => {
    content.segments.forEach((segment, index) => {
      const voiceoverText = useTargetLanguage
        ? segment.voiceover.targetLanguageText
        : segment.voiceover.defaultLanguageText;

      const fieldInitialValues: Record<string, string> = {
        [getFieldName(index, 'visuals')]: segment.visuals || '',
        [getFieldName(index, 'voiceover')]: voiceoverText || '',
        [getFieldName(index, 'keyAction')]: segment.keyAction || '',
        [getFieldName(index, 'shooting')]: segment.shooting || '',
        [getFieldName(index, 'sound')]: segment.sound || '',
        [getFieldName(index, 'notes')]: segment.notes || '',
      };

      Object.entries(fieldInitialValues).forEach(([fieldName, initialValue]) => {
        const fieldElement = fieldRefsMap.current.get(fieldName);
        if (fieldElement && !fieldElement.textContent) {
          fieldElement.textContent = initialValue;
        }
      });
    });
  }, [content.segments, useTargetLanguage, isExpanded]);

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  const handleToggleLanguage = () => {
    setUseTargetLanguage(!useTargetLanguage);
  };

  // 更新字段内容
  const handleFieldChange = (segmentIndex: number, field: keyof StoryBoardSegment, value: string) => {
    isUserInputRef.current = true;

    const updatedSegments = content.segments.map((segment, index) => {
      if (index === segmentIndex) {
        if (field === 'voiceover') {
          const key = useTargetLanguage ? 'targetLanguageText' : 'defaultLanguageText';
          return {
            ...segment,
            voiceover: {
              ...segment.voiceover,
              [key]: value,
            },
          };
        } else {
          return {
            ...segment,
            [field]: value,
          };
        }
      }
      return segment;
    });

    updateComponent(component.id, {
      content: {
        ...content,
        segments: updatedSegments,
      },
    }, true);
  };

  // 进入编辑模式
  const handleFocus = () => {
    if (!isComponentEditing) {
      setEditMode('editing', component.id);
    }
  };

  // 退出编辑模式
  const handleBlur = (e: React.FocusEvent) => {
    const currentTarget = e.currentTarget;

    setTimeout(() => {
      const activeElement = document.activeElement as HTMLElement;
      const isStillInComponent = activeElement && currentTarget && (
        activeElement.closest('.storyboard-container') === currentTarget.closest('.storyboard-container') &&
        (activeElement.contentEditable === 'true' || activeElement.contentEditable === '')
      );

      if (!isStillInComponent) {
        setEditMode('idle');
      }
    }, 0);
  };

  if (content.segments.length === 0) {
    return (
      <div className="storyboard-container">
        <div className="storyboard-header">
          <h3 className="storyboard-title">
            {component.metadata?.title || '分镜脚本'}
          </h3>
        </div>
        <div className="empty-state">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M9 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2"/>
            <polyline points="9 2 9 8 15 8" stroke="currentColor" strokeWidth="2"/>
          </svg>
          <div>暂无分镜数据</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`storyboard-container ${isLoading ? 'loading' : ''}`}>
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">正在生成分镜脚本...</div>
        </div>
      )}

      {/* 头部 */}
      <div className="storyboard-header">
        <h3 className="storyboard-title">
          {component.metadata?.title || '分镜脚本'}
        </h3>
      </div>

      {/* 主体 - 卡片网格 */}
      <div className="storyboard-body">
        <div className="segments-grid" style={{ minWidth: `${minContentWidth}px` }}>
          {content.segments.map((segment, index) => (
            <div key={index} className="segment-card">
              {/* 卡片头部 */}
              <div className="segment-card-header">
                <div className="segment-index">{segment.index}</div>
                <div className="segment-header-info">
                  <div className="segment-time">{segment.timeRange}</div>
                  {segment.label && (
                    <div className="segment-label">{segment.label}</div>
                  )}
                </div>
              </div>

              {/* 画面描述 - 始终显示 */}
              <div className="segment-card-visuals">
                <div className="field-section">
                  <div className="field-label">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="2"/>
                      <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                    Visuals
                  </div>
                  <div
                    ref={getFieldRef(getFieldName(index, 'visuals'))}
                    className="field-content"
                    contentEditable={!isLoading}
                    tabIndex={isLoading ? -1 : 0}
                    suppressContentEditableWarning
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onInput={(e) => {
                      const value = e.currentTarget.textContent || '';
                      handleFieldChange(index, 'visuals', value);
                    }}
                  ></div>
                </div>
              </div>

              {/* 卡片内容 - 展开时显示 */}
              {isExpanded && (
                <div className="segment-card-body">
                  {/* 口播词 */}
                  <div className="field-section">
                    <div className="field-label">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" stroke="currentColor" strokeWidth="2"/>
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      Voiceover
                    </div>
                    <div
                      ref={getFieldRef(getFieldName(index, 'voiceover'))}
                      className="field-content"
                      contentEditable={!isLoading}
                      tabIndex={isLoading ? -1 : 0}
                      suppressContentEditableWarning
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={handleFocus}
                      onBlur={handleBlur}
                      onInput={(e) => {
                        const value = e.currentTarget.textContent || '';
                        handleFieldChange(index, 'voiceover', value);
                      }}
                    ></div>
                  </div>

                  {/* 关键动作 */}
                  <div className="field-section">
                    <div className="field-label">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      Key Action
                    </div>
                    <div
                      ref={getFieldRef(getFieldName(index, 'keyAction'))}
                      className="field-content"
                      contentEditable={!isLoading}
                      tabIndex={isLoading ? -1 : 0}
                      suppressContentEditableWarning
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={handleFocus}
                      onBlur={handleBlur}
                      onInput={(e) => {
                        const value = e.currentTarget.textContent || '';
                        handleFieldChange(index, 'keyAction', value);
                      }}
                    ></div>
                  </div>

                  {/* 机位/镜头 */}
                  <div className="field-section">
                    <div className="field-label">
                      <svg viewBox="0 0 24 24" fill="none">
                        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
                        <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      Shooting
                    </div>
                    <div
                      ref={getFieldRef(getFieldName(index, 'shooting'))}
                      className="field-content"
                      contentEditable={!isLoading}
                      tabIndex={isLoading ? -1 : 0}
                      suppressContentEditableWarning
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={handleFocus}
                      onBlur={handleBlur}
                      onInput={(e) => {
                        const value = e.currentTarget.textContent || '';
                        handleFieldChange(index, 'shooting', value);
                      }}
                    ></div>
                  </div>

                  {/* 音效/音乐 */}
                  <div className="field-section">
                    <div className="field-label">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      Sound
                    </div>
                    <div
                      ref={getFieldRef(getFieldName(index, 'sound'))}
                      className="field-content"
                      contentEditable={!isLoading}
                      tabIndex={isLoading ? -1 : 0}
                      suppressContentEditableWarning
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={handleFocus}
                      onBlur={handleBlur}
                      onInput={(e) => {
                        const value = e.currentTarget.textContent || '';
                        handleFieldChange(index, 'sound', value);
                      }}
                    ></div>
                  </div>

                  {/* 备注 */}
                  {segment.notes !== undefined && (
                    <div className="field-section">
                      <div className="field-label">
                        <svg viewBox="0 0 24 24" fill="none">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2"/>
                        </svg>
                        Notes
                      </div>
                      <div
                        ref={getFieldRef(getFieldName(index, 'notes'))}
                        className="field-content"
                        contentEditable={!isLoading}
                        tabIndex={isLoading ? -1 : 0}
                        suppressContentEditableWarning
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        onInput={(e) => {
                          const value = e.currentTarget.textContent || '';
                          handleFieldChange(index, 'notes', value);
                        }}
                      ></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="storyboard-actions">
        <button
          className="action-btn"
          onClick={handleToggleExpand}
          title={isExpanded ? '收起' : '展开'}
        >
          <svg viewBox="0 0 24 24" fill="none">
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
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M5 8h14M5 8a2 2 0 1 1 0-4h14a2 2 0 1 1 0 4M5 8v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" stroke="currentColor" strokeWidth="2"/>
            <path d="M9 16l3-8 3 8" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default StoryBoardComponent;
