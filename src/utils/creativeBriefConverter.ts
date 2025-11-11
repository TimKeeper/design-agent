import { CreativeBriefData } from '../types/chat';
import { CreativeBriefContent } from '../types/canvas';

/**
 * 将 Agent 的创意简报数据转换为画布组件内容
 * 直接使用 CreativeBriefData 的结构，因为两者现在完全一致
 */
export function convertAgentToCanvasData(
  agentData: CreativeBriefData
): CreativeBriefContent {
  return {
    defaultLanguageData: agentData.defaultLanguageData,
    targetLanguageData: agentData.targetLanguageData,
  };
}

/**
 * 将画布组件内容转换为 Agent 数据格式
 * 直接返回 CreativeBriefContent，因为两者现在完全一致
 */
export function convertCanvasToAgentData(
  canvasData: CreativeBriefContent
): CreativeBriefData {
  return {
    defaultLanguageData: canvasData.defaultLanguageData,
    targetLanguageData: canvasData.targetLanguageData,
  };
}

/**
 * 格式化简报展示内容（用于预览）
 * 默认使用 defaultLanguageData
 */
export function formatBriefPreview(
  data: CreativeBriefData,
  useTarget: boolean = false
): {
  header: string;
  summary: string;
  previewText: string;
} {
  const sourceData = useTarget ? data.targetLanguageData : data.defaultLanguageData;

  return {
    header: `${sourceData.title} - ${sourceData.briefId}`,
    summary: sourceData.storySummaryTitle,
    previewText: sourceData.storySummary.substring(0, 100) + '...',
  };
}

/**
 * 验证创意简报数据完整性
 * 检查 defaultLanguageData 和 targetLanguageData 是否完整
 */
export function validateCreativeBriefData(
  data: Partial<CreativeBriefData>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // 验证 defaultLanguageData
  if (!data.defaultLanguageData) {
    errors.push('缺少 defaultLanguageData');
  } else {
    if (!data.defaultLanguageData.briefId) errors.push('defaultLanguageData 缺少 briefId');
    if (!data.defaultLanguageData.title) errors.push('defaultLanguageData 缺少 title');
    if (!data.defaultLanguageData.storySummary) errors.push('defaultLanguageData 缺少 storySummary');
    if (!data.defaultLanguageData.voiceoverScript || data.defaultLanguageData.voiceoverScript.trim().length === 0) {
      errors.push('defaultLanguageData 缺少 voiceoverScript');
    }
  }

  // 验证 targetLanguageData
  if (!data.targetLanguageData) {
    errors.push('缺少 targetLanguageData');
  } else {
    if (!data.targetLanguageData.briefId) errors.push('targetLanguageData 缺少 briefId');
    if (!data.targetLanguageData.title) errors.push('targetLanguageData 缺少 title');
    if (!data.targetLanguageData.storySummary) errors.push('targetLanguageData 缺少 storySummary');
    if (!data.targetLanguageData.voiceoverScript || data.targetLanguageData.voiceoverScript.trim().length === 0) {
      errors.push('targetLanguageData 缺少 voiceoverScript');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
