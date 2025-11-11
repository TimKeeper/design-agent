import { StoryBoardData } from '../types/chat';

/**
 * 分镜脚本 Mock 数据
 * 基于实际 UI 设计的示例数据
 */
export const mockStoryBoardData: StoryBoardData = {
  segments: [
    {
      index: 1,
      timeRange: '0–3s',
      label: 'Problem Hook',
      visuals: '第一视角，旧支架上的手机在过减速带时飞出，掉在脚垫上',
      voiceover: {
        defaultLanguageText: '每次过减速带，手机都会从支架上掉下来',
        targetLanguageText: 'Every time I go over a speed bump, my phone falls off the holder'
      },
      keyAction: '手机从支架掉落',
      shooting: '第一人称视角，车内拍摄',
      sound: '手机掉落的声音'
    },
    {
      index: 2,
      timeRange: '4–7s',
      label: 'Heighten Tension',
      visuals: '驾驶员频繁低头捡手机，险些发生事故',
      voiceover: {
        defaultLanguageText: '低头捡手机，差点就出事了',
        targetLanguageText: 'Reaching down for the phone, I almost crashed'
      },
      keyAction: '驾驶员低头捡手机',
      shooting: '侧面角度，展现危险场景',
      sound: '急刹车音效'
    },
    {
      index: 3,
      timeRange: '8–13s',
      label: 'Solution Reveal',
      visuals: '展示新款手机支架，演示多种安装方式和稳定性',
      voiceover: {
        defaultLanguageText: '直到我发现了这款手机支架，再也不用担心手机掉落',
        targetLanguageText: 'Until I found this phone holder, no more worrying about drops'
      },
      keyAction: '安装新支架并测试稳定性',
      shooting: '产品特写+使用场景',
      sound: '轻快的背景音乐'
    },
    {
      index: 4,
      timeRange: '14–18s',
      label: 'CTA',
      visuals: '展示产品购买链接和优惠信息',
      voiceover: {
        defaultLanguageText: '现在下单立享8折优惠，让驾驶更安全',
        targetLanguageText: '20% off now, make your drive safer'
      },
      keyAction: '显示购买按钮',
      shooting: '产品正面特写',
      sound: '提示音效',
      notes: '记得添加购买链接'
    }
  ]
};

/**
 * UpdateArtifactDataPayload 完整示例
 */
export const mockUpdateStoryBoardPayload = {
  content: {
    contentId: 'artifact-sb-001',
    artifactType: 'StoryBoard' as const,
    usage: 200,
    data: mockStoryBoardData,
  },
};
