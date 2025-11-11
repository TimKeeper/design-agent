import { CreativeBriefData } from '../types/chat';

/**
 * 创意简报 Mock 数据
 * 基于实际 UI 设计的示例数据
 */
export const mockCreativeBriefData: CreativeBriefData = {
  defaultLanguageData: {
    briefId: 'HM-CB-002',
    title: '饮品广告主题简报',
    storySummaryTitle: '气泡饮料创意方案',
    storySummary:
      '这一瞬间被定格在时光之中，仿佛一切都在轻快地跳跃着。气泡飞舞，色彩闪耀，每一口饮品都诉说着欢乐与清爽的故事。',
    voiceoverScript:
      '轻轻一口，气泡在舌尖跳舞。\n\n' +
      '甜与酸的完美平衡，就像生活中的小确幸。\n\n' +
      '第一口让你微笑，第二口让你思考，第三口让你爱上它。'
  },
  targetLanguageData: {
    briefId: 'HM-CB-002',
    title: 'Beverage Advertising Brief',
    storySummaryTitle: 'Sparkling drink creative concept',
    storySummary:
      'A refreshing moment captured in time. The bubbles dance, the colors shine, and every sip tells a story of joy and refreshment.',
    voiceoverScript:
      'Take a gentle sip, feel the bubbles dance on your tongue.\n\n' +
      'The perfect balance of sweet and sour, like little moments of happiness in life.\n\n' +
      'The first sip makes you smile, the second makes you think, the third makes you fall in love.'
  },
  agentPanelData: {
    title: '创意简报已生成，请查看',
    name: '荒漠求生主题简报',
    nextStep: '继续生成分镜',
  }
};

/**
 * 多个创意简报示例
 */
export const mockCreativeBriefs: CreativeBriefData[] = [
  mockCreativeBriefData,
  {
    defaultLanguageData: {
      briefId: 'HM-CB-002',
      title: '饮品广告主题简报',
      storySummaryTitle: '气泡饮料创意方案',
      storySummary:
        'A refreshing moment captured in time. The bubbles dance, the colors shine, and every sip tells a story of joy and refreshment.',
      voiceoverScript:
        '轻轻一口，气泡在舌尖跳舞。\n\n' +
        '甜与酸的完美平衡，就像生活中的小确幸。\n\n' +
        '第一口让你微笑，第二口让你思考，第三口让你爱上它。'
    },
    targetLanguageData: {
      briefId: 'HM-CB-002',
      title: 'Beverage Advertising Brief',
      storySummaryTitle: 'Sparkling drink creative concept',
      storySummary:
        'A refreshing moment captured in time. The bubbles dance, the colors shine, and every sip tells a story of joy and refreshment.',
      voiceoverScript:
        'Take a gentle sip, feel the bubbles dance on your tongue.\n\n' +
        'The perfect balance of sweet and sour, like little moments of happiness in life.\n\n' +
        'The first sip makes you smile, the second makes you think, the third makes you fall in love.'
    }
  },
  {
    defaultLanguageData: {
      briefId: 'HM-CB-003',
      title: '科技产品发布简报',
      storySummaryTitle: '智能设备推广方案',
      storySummary:
        'Innovation meets elegance. The future of smart home technology arrives in a sleek, compact design that transforms your daily routine.',
      voiceoverScript:
        '科技改变生活，从这一刻开始。\n\n' +
        '智能、简洁、高效——这就是未来。\n\n' +
        '一键启动，让家务变得如此简单。'
    },
    targetLanguageData: {
      briefId: 'HM-CB-003',
      title: 'Tech Product Launch Brief',
      storySummaryTitle: 'Smart device promotion concept',
      storySummary:
        'Innovation meets elegance. The future of smart home technology arrives in a sleek, compact design that transforms your daily routine.',
      voiceoverScript:
        'Technology transforms life, starting from this moment.\n\n' +
        'Smart, sleek, efficient — this is the future.\n\n' +
        'One-touch activation makes housework so simple.'
    }
  }
];

/**
 * UpdateArtifactDataPayload 完整示例
 */
export const mockUpdateArtifactPayload = {
  content: {
    contentId: 'artifact-cb-001',
    artifactType: 'CreativeBrief' as const,
    usage: 100,
    data: mockCreativeBriefData,
  },
};

/**
 * 处理中状态的简报示例
 */
export const mockProcessingBrief: CreativeBriefData = {
  defaultLanguageData: {
    briefId: 'HM-CB-004',
    title: '生成中的简报',
    storySummaryTitle: '正在处理...',
    storySummary: '',
    voiceoverScript: ''
  },
  targetLanguageData: {
    briefId: 'HM-CB-004',
    title: 'Generating Brief',
    storySummaryTitle: 'Processing...',
    storySummary: '',
    voiceoverScript: ''
  }
};
