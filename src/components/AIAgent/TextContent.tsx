import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '../CanvasComponent/MarkdownComponent.css';

interface TextContentProps {
  contentId?: string;
  text: string;
  streamState?: 'streaming' | 'completed';
}

const TextContent: React.FC<TextContentProps> = ({ text, streamState = 'completed' }) => {
  return (
    <div className="markdown-content agent rounded-xl leading-relaxed empty:hidden" data-testid="agent-text-message">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="markdown-p">{children}</p>,
        }}
      >
        {text}
      </ReactMarkdown>
      {streamState === 'streaming' && (
        <span className="streaming-cursor">▊</span>
      )}
    </div>
  );
};

export default TextContent;

