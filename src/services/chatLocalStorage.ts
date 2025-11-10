import { UnifiedMessage } from '../types/chat';

const DB_NAME = 'ChatLocalStorage';
const DB_VERSION = 1;
const STORE_NAME = 'chatMessages';

interface ChatMessagesRecord {
  chatId: string;
  messages: UnifiedMessage[];
  lastUpdated: number;
}

class ChatLocalStorage {
  private db: IDBDatabase | null = null;

  /**
   * 初始化 IndexedDB
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // 创建对象存储
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'chatId' });
          // 创建索引以便查询
          objectStore.createIndex('lastUpdated', 'lastUpdated', { unique: false });
        }
      };
    });
  }

  /**
   * 保存聊天消息到本地存储
   */
  async saveChatMessages(chatId: string, messages: UnifiedMessage[]): Promise<void> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const objectStore = transaction.objectStore(STORE_NAME);
      
      const record: ChatMessagesRecord = {
        chatId,
        messages,
        lastUpdated: Date.now(),
      };

      const request = objectStore.put(record);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        console.error('Failed to save chat messages:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 从本地存储获取聊天消息
   */
  async getChatMessages(chatId: string): Promise<UnifiedMessage[] | null> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.get(chatId);

      request.onsuccess = () => {
        const result = request.result as ChatMessagesRecord | undefined;
        resolve(result ? result.messages : null);
      };

      request.onerror = () => {
        console.error('Failed to get chat messages:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 删除聊天消息
   */
  async deleteChatMessages(chatId: string): Promise<void> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.delete(chatId);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        console.error('Failed to delete chat messages:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取所有本地存储的聊天 ID
   */
  async getAllChatIds(): Promise<string[]> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const objectStore = transaction.objectStore(STORE_NAME);
      const request = objectStore.getAllKeys();

      request.onsuccess = () => {
        resolve(request.result as string[]);
      };

      request.onerror = () => {
        console.error('Failed to get all chat IDs:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 检查聊天是否在本地存储中（用于判断是否为本地新创建的聊天）
   */
  async isLocalChat(chatId: string): Promise<boolean> {
    const messages = await this.getChatMessages(chatId);
    return messages !== null && messages.length > 0;
  }
}

export const chatLocalStorage = new ChatLocalStorage();

