import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useCanvasStore } from '../../store/canvasStore';
import { Component, MarkdownContent } from '../../types/canvas';
import './EditableContent.css';
import './MarkdownComponent.css';

interface MarkdownComponentProps {
  component: Component;
}

const MarkdownComponent: React.FC<MarkdownComponentProps> = ({ component }) => {
  const { updateComponent, editState, setEditMode } = useCanvasStore();
  const content = component.content as MarkdownContent;
  const [markdownText, setMarkdownText] = useState(content.markdown || '');
  const [isEditing, setIsEditing] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const isUserInputRef = useRef(false); // 标记是否是用户输入导致的更新
  const lastExternalContentRef = useRef(content.markdown || ''); // 记录外部内容

  const isComponentEditing = editState.mode === 'editing' && editState.editingComponentId === component.id;

  // 同步外部内容变化（仅在非用户输入时）
  useEffect(() => {
    const externalContent = content.markdown || '';
    // 如果外部内容变化且不是用户输入导致的，才更新
    if (externalContent !== lastExternalContentRef.current && !isUserInputRef.current) {
      setMarkdownText(externalContent);
      // 如果正在编辑，更新编辑器内容（但保留光标位置）
      if ((isEditing || isComponentEditing) && editorRef.current) {
        const selection = window.getSelection();
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
        const cursorNode = range ? range.startContainer : null;
        
        editorRef.current.textContent = externalContent;
        
        // 尝试恢复光标位置
        if (range && cursorNode && editorRef.current.contains(cursorNode)) {
          try {
            selection?.removeAllRanges();
            selection?.addRange(range);
          } catch (e) {
            // 如果恢复失败，将光标移到末尾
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
    isUserInputRef.current = false; // 重置标记
  }, [content.markdown, isEditing, isComponentEditing]);

  // 当进入编辑模式时，初始化编辑器内容
  useEffect(() => {
    if ((isEditing || isComponentEditing) && editorRef.current) {
      // 每次进入编辑模式时，确保编辑器内容与 markdownText 同步
      // 只在编辑器内容为空时才设置内容（避免用户输入时重置）
      const currentText = editorRef.current.textContent || '';
      
      // 如果编辑器是空的，设置内容
      if (!currentText && markdownText) {
        editorRef.current.textContent = markdownText;
        // 将光标移到末尾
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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, isComponentEditing]); // 只在编辑模式变化时执行，避免用户输入时重置

  // 处理内容编辑
  const handleContentChange = (value: string) => {
    isUserInputRef.current = true; // 标记为用户输入
    setMarkdownText(value);

    // 更新组件内容（编辑时不保存历史记录，等 blur 时再保存）
    updateComponent(component.id, {
      content: {
        ...content,
        markdown: value,
      },
    }, true); // skipHistory = true，编辑时不保存历史
  };

  // 进入编辑模式
  const handleFocus = () => {
    if (!isComponentEditing) {
      setIsEditing(true);
      setEditMode('editing', component.id);
      // 延迟聚焦编辑器，确保已经渲染
      setTimeout(() => {
        editorRef.current?.focus();
        // 将光标移到末尾
        const range = document.createRange();
        const selection = window.getSelection();
        if (editorRef.current && selection) {
          range.selectNodeContents(editorRef.current);
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }, 0);
    }
  };

  // 退出编辑模式
  const handleBlur = () => {
    setIsEditing(false);
    setEditMode('idle');
    // setEditMode 已经会保存历史记录，这里不需要重复保存
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // ESC 退出编辑
    if (e.key === 'Escape') {
      editorRef.current?.blur();
    }
    // Tab 键插入两个空格（Markdown 缩进）
    if (e.key === 'Tab') {
      e.preventDefault();
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const textNode = document.createTextNode('  '); // 两个空格
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        selection.removeAllRanges();
        selection.addRange(range);
        handleContentChange(editorRef.current?.textContent || '');
      }
    }
  };

  const isEditMode = isEditing || isComponentEditing;

  // 清理预览容器中的直接文本节点（防止重复显示）
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isEditMode && previewRef.current) {
      // 清理任何直接文本节点，只保留 ReactMarkdown 渲染的元素
      const textNodes: ChildNode[] = [];
      const walker = document.createTreeWalker(
        previewRef.current,
        NodeFilter.SHOW_TEXT,
        null
      );
      let node: Node | null;
      while ((node = walker.nextNode())) {
        // 如果文本节点是直接子节点（不是 ReactMarkdown 渲染的元素内的）
        if (node.parentNode === previewRef.current && node.textContent?.trim()) {
          textNodes.push(node as ChildNode);
        }
      }
      // 移除这些文本节点
      textNodes.forEach(textNode => {
        if (textNode.parentNode) {
          textNode.parentNode.removeChild(textNode);
        }
      });
    }
  }, [isEditMode, markdownText]);

  return (
    <div className="markdown-component">
      {isEditMode ? (
        // 编辑模式：显示原始 markdown 语法编辑器（纯文本）
        <div
          ref={editorRef}
          className="editable-content markdown-editor"
          contentEditable
          suppressContentEditableWarning
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onInput={(e) => {
            const value = e.currentTarget.textContent || '';
            handleContentChange(value);
          }}
          style={{
            minHeight: '200px',
            padding: '12px',
            border: '1px solid #e5e7eb',
            borderRadius: '4px',
            outline: 'none',
            fontSize: '14px',
            lineHeight: '1.6',
            color: '#1f2937',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontFamily: 'Monaco, Menlo, "Ubuntu Mono", Consolas, "source-code-pro", monospace',
            backgroundColor: '#f9fafb',
          }}
        />
      ) : (
        // 预览模式：只显示渲染后的 markdown 预览内容
        <div 
          ref={previewRef}
          className="markdown-preview"
          onClick={handleFocus}
          style={{ cursor: 'text' }}
        >
          {markdownText.trim() ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml={true}
              components={{
                  h1: ({ children, ...props }) => <h1 className="markdown-h1" {...props}>{children}</h1>,
                  h2: ({ children, ...props }) => <h2 className="markdown-h2" {...props}>{children}</h2>,
                  h3: ({ children, ...props }) => <h3 className="markdown-h3" {...props}>{children}</h3>,
                  p: ({ children, ...props }) => <p className="markdown-p" {...props}>{children}</p>,
                  ul: ({ children, ...props }) => <ul className="markdown-ul" {...props}>{children}</ul>,
                  ol: ({ children, ...props }) => <ol className="markdown-ol" {...props}>{children}</ol>,
                  li: ({ children, ...props }) => <li className="markdown-li" {...props}>{children}</li>,
                  code: (props: React.ComponentProps<'code'>) => {
                    const { className, children, ...restProps } = props;
                    const isInline = !className;
                    return isInline ? (
                      <code className="markdown-code-inline" {...restProps}>{children}</code>
                    ) : (
                      <code className="markdown-code-block" {...restProps}>{children}</code>
                    );
                  },
                  pre: ({ children, ...props }) => <pre className="markdown-pre" {...props}>{children}</pre>,
                  blockquote: ({ children, ...props }) => <blockquote className="markdown-blockquote" {...props}>{children}</blockquote>,
                  table: ({ children, ...props }) => <table className="markdown-table" {...props}>{children}</table>,
                  thead: ({ children, ...props }) => <thead className="markdown-thead" {...props}>{children}</thead>,
                  tbody: ({ children, ...props }) => <tbody className="markdown-tbody" {...props}>{children}</tbody>,
                  tr: ({ children, ...props }) => <tr className="markdown-tr" {...props}>{children}</tr>,
                  th: ({ children, ...props }) => <th className="markdown-th" {...props}>{children}</th>,
                  td: ({ children, ...props }) => <td className="markdown-td" {...props}>{children}</td>,
                  a: ({ children, ...props }) => <a className="markdown-a" {...props}>{children}</a>,
                  img: ({ ...props }) => <img className="markdown-img" {...props} />,
                }}
              >
                {markdownText}
              </ReactMarkdown>
          ) : (
            <div 
              className="markdown-placeholder"
            >
              点击编辑文本内容，支持 Markdown 语法...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MarkdownComponent;

