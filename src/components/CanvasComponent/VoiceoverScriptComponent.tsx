import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, VoiceoverScriptContent } from '../../types';
import './EditableContent.css';

interface VoiceoverScriptComponentProps {
  component: Component;
}

const VoiceoverScriptComponent: React.FC<VoiceoverScriptComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as VoiceoverScriptContent;
  const [chineseText, setChineseText] = useState(content.chinese || '');
  const [englishText, setEnglishText] = useState(content.english || '');
  const [isEditing, setIsEditing] = useState(false);
  const chineseRef = useRef<HTMLDivElement>(null);
  const englishRef = useRef<HTMLDivElement>(null);
  const isUserInputRef = useRef(false); // 标记是否是用户输入导致的更新
  const lastChineseContentRef = useRef(content.chinese || '');
  const lastEnglishContentRef = useRef(content.english || '');

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const externalChinese = content.chinese || '';
    const externalEnglish = content.english || '';
    
    // 如果外部内容变化且不是用户输入导致的，才更新
    if (externalChinese !== lastChineseContentRef.current && !isUserInputRef.current) {
      setChineseText(externalChinese);
      // 如果正在编辑，更新编辑器内容（但保留光标位置）
      if ((isEditing || isComponentEditing) && chineseRef.current) {
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
        
        chineseRef.current.textContent = externalChinese;
        
        // 尝试恢复光标位置
        if (range && chineseRef.current.contains(range.startContainer)) {
          try {
            selection?.removeAllRanges();
            selection?.addRange(range);
          } catch (e) {
            // 如果恢复失败，将光标移到末尾
            const newRange = document.createRange();
            newRange.selectNodeContents(chineseRef.current);
            newRange.collapse(false);
            selection?.removeAllRanges();
            selection?.addRange(newRange);
          }
        }
      }
    }
    
    if (externalEnglish !== lastEnglishContentRef.current && !isUserInputRef.current) {
      setEnglishText(externalEnglish);
      // 如果正在编辑，更新编辑器内容（但保留光标位置）
      if ((isEditing || isComponentEditing) && englishRef.current) {
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
        
        englishRef.current.textContent = externalEnglish;
        
        // 尝试恢复光标位置
        if (range && englishRef.current.contains(range.startContainer)) {
          try {
            selection?.removeAllRanges();
            selection?.addRange(range);
          } catch (e) {
            // 如果恢复失败，将光标移到末尾
            const newRange = document.createRange();
            newRange.selectNodeContents(englishRef.current);
            newRange.collapse(false);
            selection?.removeAllRanges();
            selection?.addRange(newRange);
          }
        }
      }
    }
    
    lastChineseContentRef.current = externalChinese;
    lastEnglishContentRef.current = externalEnglish;
    isUserInputRef.current = false; // 重置标记
  }, [content.chinese, content.english, isEditing, isComponentEditing]);

  // 初始化编辑器内容（组件挂载或内容变化时）
  useEffect(() => {
    // 中文编辑器初始化
    if (chineseRef.current) {
      const currentText = chineseRef.current.textContent || '';
      // 如果编辑器为空，总是设置内容（初始化）
      if (!currentText && chineseText) {
        chineseRef.current.textContent = chineseText;
      }
      // 如果编辑器不为空且内容不匹配，且不是用户输入，且不在编辑模式，才更新
      else if (currentText !== chineseText && !isUserInputRef.current && !isEditing && !isComponentEditing) {
        chineseRef.current.textContent = chineseText;
      }
    }
    // 英文编辑器初始化
    if (englishRef.current) {
      const currentText = englishRef.current.textContent || '';
      // 如果编辑器为空，总是设置内容（初始化）
      if (!currentText && englishText) {
        englishRef.current.textContent = englishText;
      }
      // 如果编辑器不为空且内容不匹配，且不是用户输入，且不在编辑模式，才更新
      else if (currentText !== englishText && !isUserInputRef.current && !isEditing && !isComponentEditing) {
        englishRef.current.textContent = englishText;
      }
    }
  }, [chineseText, englishText, isEditing, isComponentEditing]);

  // 处理内容编辑
  const handleContentChange = (field: 'chinese' | 'english', value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    if (field === 'chinese') {
      setChineseText(value);
    } else {
      setEnglishText(value);
    }

    // 更新组件内容（编辑时不保存历史记录，等 blur 时再保存）
    updateComponent(component.id, {
      content: {
        ...content,
        [field]: value,
      },
    }, true); // skipHistory = true，编辑时不保存历史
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
        activeElement.closest('.voiceover-script-component') === e.currentTarget.closest('.voiceover-script-component') &&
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
    <div className="voiceover-script-component">
      {/* 中文内容 */}
      <div className="content-section">
        <label className="content-label">中文</label>
        <div
          ref={chineseRef}
          className="editable-content"
          contentEditable
          suppressContentEditableWarning
          onFocus={handleFocus}
          onBlur={handleBlur}
          onInput={(e) => {
            const value = e.currentTarget.textContent || '';
            handleContentChange('chinese', value);
          }}
          style={{
            minHeight: '80px',
            padding: '8px',
            border: '1px solid #e5e7eb',
            borderRadius: '4px',
            outline: 'none',
            fontSize: '14px',
            lineHeight: '1.5',
            color: '#1f2937',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        />
      </div>

      {/* 英文内容 */}
      <div className="content-section" style={{ marginTop: '12px' }}>
        <label className="content-label">English</label>
        <div
          ref={englishRef}
          className="editable-content"
          contentEditable
          suppressContentEditableWarning
          onFocus={handleFocus}
          onBlur={handleBlur}
          onInput={(e) => {
            const value = e.currentTarget.textContent || '';
            handleContentChange('english', value);
          }}
          style={{
            minHeight: '80px',
            padding: '8px',
            border: '1px solid #e5e7eb',
            borderRadius: '4px',
            outline: 'none',
            fontSize: '14px',
            lineHeight: '1.5',
            color: '#1f2937',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        />
      </div>

      {/* 操作按钮 */}
      <div className="component-actions" style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
        <button className="action-button">👍</button>
        <button className="action-button">👎</button>
        <button className="action-button">💬</button>
        {content.points && (
          <span className="points-indicator">{content.points} 积分</span>
        )}
      </div>
    </div>
  );
};

export default VoiceoverScriptComponent;

