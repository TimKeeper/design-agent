import React from 'react';
import { CreativeBriefData, StoryBoardData, StoryBoardVideoData } from '../../types/chat';
import CreativeBriefArtifact from './CreativeBriefArtifact';
import StoryBoardArtifact from './StoryBoardArtifact';
import StoryBoardVideoArtifact from './StoryBoardVideoArtifact';

interface ArtifactContentProps {
  artifactId: string;
  type?: string;
  title?: string;
  data?: CreativeBriefData | StoryBoardData | StoryBoardVideoData | Record<string, unknown> | null;
  usage?: number;
  isLoading?: boolean;
}

const ArtifactContent: React.FC<ArtifactContentProps> = ({
  artifactId,
  type,
  title,
  data,
  usage,
  isLoading = false
}) => {
  if (isLoading || !data) {
    // 根据类型显示不同的加载文本
    let loadingText = '加载中...';
    if (type === 'CreativeBrief') {
      loadingText = '正在生成创意简报...';
    } else if (type === 'StoryBoard') {
      loadingText = '正在生成分镜脚本...';
    } else if (type === 'StoryBoardVideo') {
      loadingText = '正在生成分镜视频...';
    } else if (type?.includes('report')) {
      loadingText = '正在生成分析报告...';
    }

    return (
      <div className="artifact-loading flex items-center justify-center p-8 rounded-lg bg-gray-50 border border-gray-200">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm font-medium text-gray-700">{loadingText}</span>
            {type && <span className="text-xs text-gray-400">类型: {type}</span>}
          </div>
        </div>
      </div>
    );
  }

  // 根据 artifact type 渲染不同的内容
  const renderArtifact = () => {
    // CreativeBrief 类型
    if (type === 'CreativeBrief') {
      return (
        <CreativeBriefArtifact
          contentId={artifactId}
          data={data as unknown as CreativeBriefData}
          usage={usage}
        />
      );
    }

    // StoryBoard 类型
    if (type === 'StoryBoard') {
      return (
        <StoryBoardArtifact
          contentId={artifactId}
          data={data as unknown as StoryBoardData}
          usage={usage}
        />
      );
    }

    // StoryBoardVideo 类型
    if (type === 'StoryBoardVideo') {
      return (
        <StoryBoardVideoArtifact
          contentId={artifactId}
          data={data as unknown as StoryBoardVideoData}
          usage={usage}
        />
      );
    }

    if (type === 'product_analysis_report' || type?.includes('report')) {
      // 产品分析报告 - 使用 Record<string, unknown> 类型
      const reportData = data as Record<string, unknown> | undefined;
      const imageUrl = reportData?.imageUrl as string | undefined;
      const keyFeatures = reportData?.keyFeatures as string[] | undefined;
      const targetAudience = reportData?.targetAudience as string | undefined;
      const designStyle = reportData?.designStyle as string | undefined;
      const sellingPoints = reportData?.sellingPoints as string[] | undefined;
      const summary = reportData?.summary as string | undefined;

      return (
        <div className="artifact-report rounded-lg border border-gray-200 bg-white overflow-hidden">
          {imageUrl && (
            <div className="artifact-image w-full">
              <img 
                src={imageUrl} 
                alt={title || '产品分析'} 
                className="w-full h-auto object-cover"
              />
            </div>
          )}
          <div className="p-4 space-y-4">
            {title && (
              <h3 className="text-lg font-semibold text-[#2F3640]">{title}</h3>
            )}
            {summary && (
              <p className="text-sm text-[#2F3640] leading-relaxed">{summary}</p>
            )}
            {keyFeatures && keyFeatures.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[#2F3640] mb-2">核心特性</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-[#86909C]">
                  {keyFeatures.map((feature, idx) => (
                    <li key={idx}>{feature}</li>
                  ))}
                </ul>
              </div>
            )}
            {sellingPoints && sellingPoints.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[#2F3640] mb-2">卖点</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-[#86909C]">
                  {sellingPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}
            {targetAudience && (
              <div>
                <h4 className="text-sm font-semibold text-[#2F3640] mb-2">目标受众</h4>
                <p className="text-sm text-[#86909C]">{targetAudience}</p>
              </div>
            )}
            {designStyle && (
              <div>
                <h4 className="text-sm font-semibold text-[#2F3640] mb-2">设计风格</h4>
                <p className="text-sm text-[#86909C]">{designStyle}</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 默认渲染：显示 JSON 数据
    return (
      <div className="artifact-default rounded-lg border border-gray-200 bg-white p-4">
        {title && (
          <h3 className="text-lg font-semibold text-[#2F3640] mb-2">{title}</h3>
        )}
        <pre className="text-xs text-[#86909C] overflow-auto">
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    );
  };

  return (
    <div
      className="artifact-content"
      data-artifact-id={artifactId}
    >
      {renderArtifact()}
    </div>
  );
};

export default ArtifactContent;

