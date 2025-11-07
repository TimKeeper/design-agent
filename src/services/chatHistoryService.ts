import { Chat, ChatMessage } from '../types/chat';

class ChatHistoryService {
  private dbName = 'chatHistory';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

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

        if (!db.objectStoreNames.contains('threads')) {
          db.createObjectStore('threads', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('messages')) {
          const messageStore = db.createObjectStore('messages', { keyPath: 'id' });
          messageStore.createIndex('threadId', 'chatId', { unique: false });
          messageStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  async saveThread(chat: Chat): Promise<void> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction(['threads'], 'readwrite');
      const store = transaction.objectStore('threads');
      const request = store.put(chat);

      request.onsuccess = () => resolve();
      request.onerror = () => {
        console.error('Failed to save thread:', request.error);
        reject(request.error);
      };
    });
  }

  async saveMessages(chatId: string, messages: ChatMessage[]): Promise<void> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction(['messages'], 'readwrite');
      const store = transaction.objectStore('messages');

      const promises = messages.map((message) => {
        return new Promise<void>((resolveMsg, rejectMsg) => {
          const request = store.put({ ...message, chatId: message.chatId || chatId });
          request.onsuccess = () => resolveMsg();
          request.onerror = () => rejectMsg(request.error);
        });
      });

      Promise.all(promises)
        .then(() => resolve())
        .catch((error) => {
          console.error('Failed to save messages:', error);
          reject(error);
        });
    });
  }

  async loadChats(projectId: string): Promise<Chat[]> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction(['threads'], 'readonly');
      const store = transaction.objectStore('threads');
      const request = store.getAll();

      request.onsuccess = () => {
        const chats = (request.result as Chat[]).filter(
          (chat) => chat.projectId === projectId
        );
        resolve(chats);
      };

      request.onerror = () => {
        console.error('Failed to load chats:', request.error);
        reject(request.error);
      };
    });
  }

  async loadMessages(chatId: string): Promise<ChatMessage[]> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction(['messages'], 'readonly');
      const store = transaction.objectStore('messages');
      const index = store.index('threadId');
      const request = index.getAll(chatId);

      request.onsuccess = () => {
        const messages = (request.result as ChatMessage[]).sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        resolve(messages);
      };

      request.onerror = () => {
        console.error('Failed to load messages:', request.error);
        reject(request.error);
      };
    });
  }

  async deleteThread(chatId: string): Promise<void> {
    if (!this.db) {
      await this.init();
    }

    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = this.db.transaction(['threads', 'messages'], 'readwrite');
      
      const threadStore = transaction.objectStore('threads');
      const threadRequest = threadStore.delete(chatId);

      const messageStore = transaction.objectStore('messages');
      const index = messageStore.index('threadId');
      const messageRequest = index.getAll(chatId);

      messageRequest.onsuccess = () => {
        const messages = messageRequest.result;
        const deletePromises = messages.map((msg: ChatMessage) => {
          return new Promise<void>((resolveMsg, rejectMsg) => {
            const deleteRequest = messageStore.delete(msg.id);
            deleteRequest.onsuccess = () => resolveMsg();
            deleteRequest.onerror = () => rejectMsg(deleteRequest.error);
          });
        });

        Promise.all(deletePromises)
          .then(() => {
            threadRequest.onsuccess = () => resolve();
            threadRequest.onerror = () => reject(threadRequest.error);
          })
          .catch((error) => {
            console.error('Failed to delete messages:', error);
            reject(error);
          });
      };

      messageRequest.onerror = () => {
        console.error('Failed to load messages for deletion:', messageRequest.error);
        reject(messageRequest.error);
      };
    });
  }
}

export const chatHistoryService = new ChatHistoryService();

