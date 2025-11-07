class ChatHistoryService {
  private dbName = 'chatHistory';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    
  }

  async saveChat(chat: Chat): Promise<void> {
    
  }

  async saveMessages(chatId: string, messages: ): Promise<void> {
    
  }

  async loadChats(projectId: string): Promise<> {
    
  }

  async loadMessages(chatId: string): Promise<> {
    
  }

  async deleteChat(chatId: string): Promise<void> {
    
  }
}

export const chatHistoryService = new ChatHistoryService();

