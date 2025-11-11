import React from 'react';
import { CreativeBriefData } from '../../types/chat';
import { useCanvasStore } from '../../store/canvasStore';
import { useChatStore } from '../../store/chatStore';

interface CreativeBriefArtifactProps {
  contentId: string;
  data: CreativeBriefData;
  usage?: number;
}

const CreativeBriefArtifact: React.FC<CreativeBriefArtifactProps> = ({
  contentId,
  data,
  usage,
}) => {
  const { locateComponentByAgentId } = useCanvasStore();
  const { sendMessage } = useChatStore();

  // 处理定位到画布
  const handleLocate = (e: React.MouseEvent) => {
    e.stopPropagation();
    locateComponentByAgentId(contentId);
  };

  // 处理下一步按钮点击
  const handleNextStep = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data.agentPanelData?.nextStep) {
      sendMessage(data.agentPanelData.nextStep);
    }
  };

  const { agentPanelData } = data;

  if (!agentPanelData) {
    return null;
  }

  return (
    <div className="creative-brief-artifact">
      {/* 顶部文案 */}
      {agentPanelData.title && (
        <div className="brief-artifact-header text-sm text-[#86909C] mb-3">
          {agentPanelData.title}
        </div>
      )}

      {/* 主卡片 */}
      <div className="brief-artifact-card bg-gradient-to-r from-[#FFB84D] to-[#FF9F4D] rounded-xl p-5 relative">
        {/* 图标 */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/90 rounded-lg flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                  stroke="#FF9F4D"
                  strokeWidth="2"
                />
                <polyline points="14 2 14 8 20 8" stroke="#FF9F4D" strokeWidth="2" />
              </svg>
            </div>
            <div>
              <div className="text-white text-base font-semibold">
                {agentPanelData.name}
              </div>
              <div className="text-white/80 text-sm">
                {data.defaultLanguageData?.briefId || data.targetLanguageData?.briefId}
              </div>
            </div>
          </div>

          {/* 定位图标 */}
          <button
            onClick={handleLocate}
            className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors"
            title="定位到画布"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
                stroke="white"
                strokeWidth="2"
              />
              <circle cx="12" cy="10" r="3" stroke="white" strokeWidth="2" />
            </svg>
          </button>
        </div>

        {/* 底部：下一步和积分 */}
        {(agentPanelData.nextStep || usage !== undefined) && (
          <div className="flex items-center justify-between gap-3 mt-4">
            {/* 下一步按钮 */}
            {agentPanelData.nextStep && (
              <button
                onClick={handleNextStep}
                className="flex-1 bg-white/90 hover:bg-white text-[#FF9F4D] font-medium py-2.5 px-4 rounded-lg transition-colors text-sm"
              >
                按钮：{agentPanelData.nextStep}
              </button>
            )}

            {/* 积分显示 */}
            {usage !== undefined && (
              <div className="text-white/70 text-sm whitespace-nowrap">
                {usage} 积分
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreativeBriefArtifact;
