import { ChatListResponse } from '../types/chat';

// 模拟历史记录数据，格式与 WebSocket 消息格式一致
export const chatListMock: ChatListResponse = {
  page: 1,
  total: 2,
  pageSize: 100,
  data: [
    {
      id: "chat-001",
      title: "手机支架宣传视频",
      projectId: "project-001",
      updateTimestamp: Date.now() - 7200000, // 2小时前
    },
    {
      id: "chat-002",
      title: "产品介绍文案",
      projectId: "project-001",
      updateTimestamp: Date.now() - 10800000, // 3小时前
    },
  ],
}


