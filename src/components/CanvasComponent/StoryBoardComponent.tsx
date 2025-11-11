import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, StoryBoardContent, StoryBoardSegment } from '../../types/canvas';
import './EditableContent.css';

interface StoryBoardComponentProps {
  component: Component;
}

const StoryBoardComponent: React.FC<StoryBoardComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as StoryBoardContent;
  const [segments, setSegments] = useState<StoryBoardSegment[]>(content.segments || []);
  const [isEditing, setIsEditing] = useState(false);
  const isUserInputRef = useRef(false); // 标记是否是用户输入导致的更新
  const lastSegmentsRef = useRef<StoryBoardSegment[]>(content.segments || []);
  const segmentRefsMap = useRef<Map<string, HTMLDivElement>>(new Map()); // 存储每个字段的 ref

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const externalSegments = content.segments || [];
    const segmentsChanged = JSON.stringify(externalSegments) !== JSON.stringify(lastSegmentsRef.current);
    
    if (segmentsChanged && !isUserInputRef.current) {
      setSegments(externalSegments);
      
      // 如果正在编辑，更新编辑器内容（但保留光标位置）
      if (isEditing || isComponentEditing) {
        externalSegments.forEach((segment, index) => {
          const fields: Array<keyof StoryBoardSegment> = ['storySummary', 'visuals', 'problemHighlight'];
          fields.forEach(field => {
            if (segment[field]) {
              const refKey = `${index}-${field}`;
              const element = segmentRefsMap.current.get(refKey);
              if (element) {
                const selection = window.getSelection();
                const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
                
                element.textContent = segment[field] || '';
                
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
              }
            }
          });
        });
      }
    }
    
    lastSegmentsRef.current = externalSegments;
    isUserInputRef.current = false; // 重置标记
  }, [content.segments, isEditing, isComponentEditing]);

  // 处理段落实例编辑
  const handleSegmentChange = (index: number, field: keyof StoryBoardSegment, value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    const updatedSegments = [...segments];
    updatedSegments[index] = {
      ...updatedSegments[index],
      [field]: value,
    };
    setSegments(updatedSegments);

    // 更新组件内容（编辑时不保存历史记录，等 blur 时再保存）
    updateComponent(component.id, {
      content: {
        ...content,
        segments: updatedSegments,
      },
    }, true); // skipHistory = true，编辑时不保存历史
  };

  // 获取或创建字段的 ref
  const getFieldRef = (index: number, field: keyof StoryBoardSegment): ((el: HTMLDivElement | null) => void) => {
    return (el: HTMLDivElement | null) => {
      const refKey = `${index}-${field}`;
      if (el) {
        segmentRefsMap.current.set(refKey, el);
        // 初始化内容（仅在为空时）
        if (!el.textContent && segments[index]?.[field]) {
          el.textContent = segments[index][field] || '';
        }
      } else {
        segmentRefsMap.current.delete(refKey);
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
    // 延迟检查，如果焦点移到了同一组件内的其他可编辑字段，则不退出编辑模式
    setTimeout(() => {
      const activeElement = document.activeElement as HTMLElement;
      // 检查焦点是否还在当前组件内的可编辑字段上
      const isStillInComponent = activeElement && (
        activeElement.closest('.storyboard-component') === e.currentTarget.closest('.storyboard-component') &&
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
    <div className="storyboard-component">
      <div className="storyboard-header">
        <span className="script-id">分镜脚本 {content.scriptId || 'S0001'}</span>
      </div>

      <div className="segments-container">
        {segments.map((segment, index) => (
          <div key={index} className="segment-card">
            <div className="segment-header">
              <span className="segment-time">{segment.timeRange}</span>
              <span className="segment-title">{segment.title}</span>
            </div>

            <div className="segment-content">
              <label className="content-label">概要故事</label>
              <div
                ref={getFieldRef(index, 'storySummary')}
                className="editable-content"
                contentEditable
                suppressContentEditableWarning
                onFocus={handleFocus}
                onBlur={handleBlur}
                onInput={(e) => {
                  const value = e.currentTarget.textContent || '';
                  handleSegmentChange(index, 'storySummary', value);
                }}
                style={{
                  minHeight: '60px',
                  padding: '8px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '4px',
                  outline: 'none',
                  fontSize: '13px',
                  lineHeight: '1.5',
                  color: '#1f2937',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  marginTop: '4px',
                }}
              />

              {segment.visuals && (
                <div style={{ marginTop: '8px' }}>
                  <label className="content-label">画面内容</label>
                  <div
                    ref={getFieldRef(index, 'visuals')}
                    className="editable-content"
                    contentEditable
                    suppressContentEditableWarning
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onInput={(e) => {
                      const value = e.currentTarget.textContent || '';
                      handleSegmentChange(index, 'visuals', value);
                    }}
                    style={{
                      minHeight: '40px',
                      padding: '8px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '4px',
                      outline: 'none',
                      fontSize: '12px',
                      lineHeight: '1.5',
                      color: '#6b7280',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      marginTop: '4px',
                    }}
                  />
                </div>
              )}

              {segment.problemHighlight && (
                <div style={{ marginTop: '8px' }}>
                  <label className="content-label">痛点特写</label>
                  <div
                    ref={getFieldRef(index, 'problemHighlight')}
                    className="editable-content"
                    contentEditable
                    suppressContentEditableWarning
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onInput={(e) => {
                      const value = e.currentTarget.textContent || '';
                      handleSegmentChange(index, 'problemHighlight', value);
                    }}
                    style={{
                      minHeight: '40px',
                      padding: '8px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '4px',
                      outline: 'none',
                      fontSize: '12px',
                      lineHeight: '1.5',
                      color: '#6b7280',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      marginTop: '4px',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StoryBoardComponent;

