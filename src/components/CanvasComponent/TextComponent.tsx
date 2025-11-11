import React, { useState, useRef, useEffect } from 'react';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, TextContent } from '../../types/canvas';
import './EditableContent.css';
import './TextComponent.css';

interface TextComponentProps {
  component: Component;
}

const TextComponent: React.FC<TextComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as TextContent;
  const [text, setText] = useState(content.text || '');
  const [isEditing, setIsEditing] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const isUserInputRef = useRef(false);
  const lastExternalContentRef = useRef(content.text || '');

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;

  useEffect(() => {
    const externalContent = content.text || '';
    if (externalContent !== lastExternalContentRef.current && !isUserInputRef.current) {
      setText(externalContent);
      if ((isEditing || isComponentEditing) && editorRef.current) {
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
        const cursorNode = range ? range.startContainer : null;
        
        editorRef.current.textContent = externalContent;
        
        if (range && cursorNode && editorRef.current.contains(cursorNode)) {
          try {
            selection?.removeAllRanges();
            selection?.addRange(range);
          } catch (e) {
            const newRange = document.createRange();
            newRange.selectNodeContents(editorRef.current);
            newRange.collapse(false);
            selection?.removeAllRanges();
            selection?.addRange(newRange);
          }
        }
      }
    }
    lastExternalContentRef.current = externalContent;
    isUserInputRef.current = false;
  }, [content.text, isEditing, isComponentEditing]);

  useEffect(() => {
    if ((isEditing || isComponentEditing) && editorRef.current) {
      const currentText = editorRef.current.textContent || '';
      if (!currentText && text) {
        editorRef.current.textContent = text;
        setTimeout(() => {
          const selection = window.getSelection();
          if (editorRef.current && selection) {
            const newRange = document.createRange();
            newRange.selectNodeContents(editorRef.current);
            newRange.collapse(false);
            selection.removeAllRanges();
            selection.addRange(newRange);
          }
        }, 0);
      }
    } else if (!isEditing && !isComponentEditing && editorRef.current) {
      editorRef.current.textContent = text;
    }
  }, [isEditing, isComponentEditing, text]);

  // 当进入编辑模式时，自动聚焦到输入框
  useEffect(() => {
    if (isComponentEditing && editorRef.current) {
      // 使用 requestAnimationFrame 确保 DOM 已更新
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          // 移动光标到末尾
          const selection = window.getSelection();
          if (selection && editorRef.current) {
            const range = document.createRange();
            range.selectNodeContents(editorRef.current);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      });
    }
  }, [isComponentEditing]);

  const handleContentChange = () => {
    if (!editorRef.current) return;
    
    isUserInputRef.current = true;
    const newText = editorRef.current.textContent || '';
    setText(newText);
    
    updateComponent(component.id, {
      content: {
        text: newText,
      },
    }, true);
  };

  const handleFocus = () => {
    setIsEditing(true);
    setEditMode('editing', component.id);
  };

  const handleBlur = () => {
    setTimeout(() => {
      const activeElement = document.activeElement as HTMLElement;
      const isStillInComponent = activeElement && (
        activeElement.closest('.text-component') === editorRef.current?.closest('.text-component') &&
        (activeElement.contentEditable === 'true' || activeElement.contentEditable === '')
      );

      if (!isStillInComponent) {
        setIsEditing(false);
        setEditMode('idle');
      }
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      editorRef.current?.blur();
      return;
    }
    
    if (e.key === 'Enter' && !e.shiftKey) {
      document.execCommand('insertLineBreak', false);
      e.preventDefault();
    }
  };

  return (
    <div className="text-component">
      {isEditing || isComponentEditing ? (
        <div
          ref={editorRef}
          className="text-editor editable-content"
          contentEditable
          onInput={handleContentChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          suppressContentEditableWarning
        />
      ) : (
        <div
          className="text-display"
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            setIsEditing(true);
            setEditMode('editing', component.id);
            setTimeout(() => {
              editorRef.current?.focus();
            }, 0);
          }}
        >
          {text || <span className="text-placeholder">点击输入文本</span>}
        </div>
      )}
    </div>
  );
};

export default TextComponent;

