import { CreativeBriefData } from '../types/chat';
import { CreativeBriefContent } from '../types/canvas';

/**
 * 将 Agent 的创意简报数据转换为画布组件内容
 * 从 CreativeBriefData 提取画布需要的字段
 */
export function convertAgentToCanvasData(
  agentData: CreativeBriefData
): CreativeBriefContent {
  return {
    description: agentData.description,
    voiceoverScript: agentData.voiceoverScript,
  };
}

/**
 * 将画布组件内容转换为 Agent 数据格式
 * 注意：画布内容不包含 agentPanelData，如需要需单独添加
 */
export function convertCanvasToAgentData(
  canvasData: CreativeBriefContent
): CreativeBriefData {
  return {
    description: canvasData.description,
    voiceoverScript: canvasData.voiceoverScript,
  };
}

/**
 * 格式化简报展示内容（用于预览）
 * @param data - 创意简报数据
 * @param useTarget - 是否使用目标语言（默认使用默认语言）
 */
export function formatBriefPreview(
  data: CreativeBriefData,
  useTarget: boolean = false
): {
  summary: string;
  previewText: string;
} {
  const voiceoverText = useTarget
    ? data.voiceoverScript.targetLanguageText
    : data.voiceoverScript.defaultLanguageText;

  return {
    summary: data.description,
    previewText: voiceoverText.substring(0, 100) + (voiceoverText.length > 100 ? '...' : ''),
  };
}

/**
 * 验证创意简报数据完整性
 * 检查 description 和 voiceoverScript 是否完整
 */
export function validateCreativeBriefData(
  data: Partial<CreativeBriefData>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // 验证 description
  if (!data.description || data.description.trim().length === 0) {
    errors.push('缺少 description');
  }

  // 验证 voiceoverScript
  if (!data.voiceoverScript) {
    errors.push('缺少 voiceoverScript');
  } else {
    if (!data.voiceoverScript.defaultLanguageText || data.voiceoverScript.defaultLanguageText.trim().length === 0) {
      errors.push('voiceoverScript 缺少 defaultLanguageText');
    }
    if (!data.voiceoverScript.targetLanguageText || data.voiceoverScript.targetLanguageText.trim().length === 0) {
      errors.push('voiceoverScript 缺少 targetLanguageText');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
