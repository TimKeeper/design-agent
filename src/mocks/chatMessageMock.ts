import { UnifiedMessage } from '../types/chat';

// 模拟历史记录数据，格式与 WebSocket 消息格式一致
export const chatHistoryMock1: UnifiedMessage[] = [
  {
    id: "chat-001",
    timestamp: Date.now() - 3610000, // 1小时前
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: null,
      actionId: null,
      stepId: null,
      version: 1,
      language: null,
    },
    source: "client",
    event: "system.turn.start",
    payload: {},
  },
  {
    id: "chat-001",
    timestamp: Date.now() - 3600000, // 1小时前
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: null,
      actionId: null,
      stepId: null,
      version: 1,
      language: null,
    },
    source: "client",
    event: "user.message.send",
    payload: {
      content: {
        text: "帮我制作一个手机支架宣传视频",
      },
    },
  },
  {
    id: "msg-002",
    timestamp: Date.now() - 3590000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-001",
        type: "text",
        text: "好的，我来帮您制作手机支架宣传视频。让我先为您制定一个详细的计划。",
      },
    },
  },
  {
    id: "msg-003",
    timestamp: Date.now() - 3580000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.plan.create",
    payload: {
      branchId: "job-123",
      title: "手机支架宣传视频制作",
      steps: [
        {
          stepId: "step-01",
          title: "产品分析",
          status: "pending",
        },
        {
          stepId: "step-02",
          title: "竞品分析",
          status: "pending",
        },
        {
          stepId: "step-03",
          title: "创意简报",
          status: "pending",
        },
        {
          stepId: "step-04",
          title: "分镜脚本",
          status: "pending",
        },
        {
          stepId: "step-05",
          title: "视频生成",
          status: "pending",
        },
      ],
    },
  },
  {
    id: "msg-004",
    timestamp: Date.now() - 3570000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-01",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-01",
      status: "running",
      message: "正在分析您的商品...",
      progress: null,
    },
  },
  {
    id: "msg-005",
    timestamp: Date.now() - 3560000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-01",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-01",
      status: "completed",
      message: null,
      progress: null,
    },
  },
  {
    id: "msg-006",
    timestamp: Date.now() - 3550000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-02",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-02",
      status: "running",
      message: "正在分析竞品...",
      progress: null,
    },
  },
  {
    id: "msg-007",
    timestamp: Date.now() - 3540000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-02",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-02",
      status: "completed",
      message: null,
      progress: null,
    },
  },
  {
    id: "msg-008",
    timestamp: Date.now() - 3530000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-03",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-03",
      status: "completed",
      message: null,
      progress: null,
    },
  },
  {
    id: "msg-009",
    timestamp: Date.now() - 3520000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-04",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-04",
      status: "completed",
      message: null,
      progress: null,
    },
  },
  {
    id: "msg-010",
    timestamp: Date.now() - 3510000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: "step-05",
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.step.status",
    payload: {
      stepId: "step-05",
      status: "completed",
      message: null,
      progress: null,
    },
  },
  {
    id: "msg-011",
    timestamp: Date.now() - 3500000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        type: "artifact",
        contentId: "art-001",
        artifactType: "product_analysis_report",
      },
    },
  },
  {
    id: "msg-012",
    timestamp: Date.now() - 3490000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.artifact.data",
    payload: {
      content: {
        contentId: "art-001",
        artifactType: "product_analysis_report",
        usage: 50,
        data: {
          imageUrl: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400",
          keyFeatures: [
            "金属材质",
            "多角度调节",
            "便携折叠",
          ],
          targetAudience: "数码爱好者, 办公室职员",
          designStyle: "现代简约",
          sellingPoints: [
            "高稳定性",
            "节省桌面空间",
          ],
          summary: "这是一款面向现代办公人群的高品质手机支架，采用金属材质制造，支持多角度调节，折叠设计便于携带。",
        },
      },
    },
  },
  {
    id: "msg-013",
    timestamp: Date.now() - 3480000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-002",
        type: "text",
        text: "我已经完成了产品分析和竞品分析，并为您生成了详细的产品分析报告。接下来我将继续制作创意简报和分镜脚本。",
      },
    },
  },
  {
    id: "msg-014",
    timestamp: Date.now() - 3481000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-007",
        type: "artifact",
        title: "饮品广告主题简报",
        artifactType: "CreativeBrief",
      },
    },
  },
  {
    id: "msg-015",
    timestamp: Date.now() - 3482000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.artifact.data",
    payload: {
      content: {
        contentId: "content-007",
        artifactType: "CreativeBrief",
        usage: 114,
        data: {
          description: '这一瞬间被定格在时光之中，仿佛一切都在轻快地跳跃着。气泡飞舞，色彩闪耀，每一口饮品都诉说着欢乐与清爽的故事。',
          voiceoverScript: {
            defaultLanguageText:
              '轻轻一口，气泡在舌尖跳舞。\n\n' +
              '甜与酸的完美平衡，就像生活中的小确幸。\n\n' +
              '第一口让你微笑，第二口让你思考，第三口让你爱上它。',
            targetLanguageText:
              'Take a gentle sip, feel the bubbles dance on your tongue.\n\n' +
              'The perfect balance of sweet and sour, like little moments of happiness in life.\n\n' +
              'The first sip makes you smile, the second makes you think, the third makes you fall in love.'
          },
          agentPanelData: {
            title: '创意简报已生成，请查看',
            name: '荒漠求生主题简报',
            nextStep: '继续生成分镜',
          },
        }
      },
    },
  },
  {
    id: "msg-015",
    timestamp: Date.now() - 3484000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-009",
        type: "artifact",
        title: "饮品广告分镜脚本",
        artifactType: "StoryBoard",
      },
    },
  },
  {
    id: "msg-016",
    timestamp: Date.now() - 3485000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.artifact.data",
    payload: {
      content: {
        contentId: "content-009",
        artifactType: "StoryBoard",
        usage: 114,
        data: {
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
          ],
          agentPanelData: {
            title: '分镜脚本已生成，请查看',
            name: '饮品广告分镜脚本',
            nextStep: '继续生成视频',
          },
        }
      },
    },
  },
  {
    id: "msg-015",
    timestamp: Date.now() - 3486000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-010",
        type: "artifact",
        title: "饮品广告分镜视频",
        artifactType: "StoryBoardVideo",
      },
    },
  },
  {
    id: "msg-016",
    timestamp: Date.now() - 3487000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "update.artifact.data",
    payload: {
      content: {
        contentId: "content-010",
        artifactType: "StoryBoardVideo",
        usage: 114,
        data: {
          videoList: [
            {
              src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
              alt: '分镜视频片段1',
              fit: 'contain',
            },
            {
              src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
              alt: '分镜视频片段2',
              fit: 'contain',
            },
            {
              src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
              alt: '分镜视频片段3',
              fit: 'contain',
            },
            {
              src: 'https://cdn.sorators.com/b6ec6604-76e3-4034-bf35-5022d1641e67.mp4',
              alt: '分镜视频片段4',
              fit: 'contain',
            },
          ],
          agentPanelData: {
            title: '分镜视频已生成，请查看',
            name: '饮品广告分镜脚本',
            nextStep: null,
          },
        }
      },
    },
  },
  {
    id: "msg-017",
    timestamp: Date.now() - 3488000,
    metadata: {
      chatId: "chat-001",
      projectId: "project-001",
      branchId: "job-123",
      actionId: "action-001",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "system.turn.end",
    payload: {},
  },
];

export const chatHistoryMock2: UnifiedMessage[] = [
  {
    id: "chat-002",
    timestamp: Date.now() - 5400000, // 1.5小时前
    metadata: {
      chatId: "chat-002",
      projectId: "project-001",
      branchId: null,
      actionId: null,
      stepId: null,
      version: 1,
      language: null,
    },
    source: "client",
    event: "user.message.send",
    payload: {
      content: {
        text: "帮我写一份产品介绍文案，产品是一款智能手表。",
      },
    },
  },
  {
    id: "msg-102",
    timestamp: Date.now() - 5390000,
    metadata: {
      chatId: "chat-002",
      projectId: "project-001",
      branchId: "job-456",
      actionId: "action-002",
      stepId: null,
      version: 1,
      language: null,
    },
    source: "server",
    event: "display.content.append",
    payload: {
      streamState: "completed",
      content: {
        contentId: "content-101",
        type: "text",
        text: "好的，我来帮您撰写智能手表的产品介绍文案。让我先了解一下产品的主要功能和特点。",
      },
    },
  },
];


