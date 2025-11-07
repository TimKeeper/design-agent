export interface ApiResponse<T = unknown> {
  code: number;
  msg: string | null;
  data: T;
}

export interface RequestConfig {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
}

export interface ApiError extends Error {
  code: number;
  msg: string | null;
  data?: unknown;
}

interface ImportMetaEnv {
  VITE_USE_MOCK?: string;
  VITE_API_URL?: string;
  VITE_AUTH_TOKEN?: string;
  VITE_LANGUAGE?: string;
}

const env = (import.meta as unknown as { env?: ImportMetaEnv }).env;

class HttpClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;
  private defaultTimeout: number;

  constructor() {
    this.baseURL = env?.VITE_API_URL || '';
    this.defaultTimeout = 30000;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };

    this.updateLanguage();
    this.updateAuthToken();
  }

  private updateLanguage(): void {
    const language = env?.VITE_LANGUAGE || localStorage.getItem('language') || navigator.language || 'zh-CN';
    if (language) {
      this.defaultHeaders['Accept-Language'] = language;
    }
  }

  private updateAuthToken(): void {
    const token = env?.VITE_AUTH_TOKEN || this.getAuthToken();
    if (token) {
      this.defaultHeaders['Authorization'] = `Bearer ${token}`;
    } else {
      delete this.defaultHeaders['Authorization'];
    }
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  }

  private getHeaders(config?: RequestConfig): HeadersInit {
    return {
      ...this.defaultHeaders,
      ...config?.headers,
    };
  }

  private handleErrorCode(code: number, msg: string | null): void {
    switch (code) {
      case 401:
      case 403:
        this.handleUnauthorized();
        break;
      case 429:
        console.warn('Rate limit exceeded');
        break;
      default:
        break;
    }
  }

  private handleUnauthorized(): void {
    this.setAuthToken('');
    localStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_token');
    window.location.href = '/login';
  }

  private async request<T = unknown>(
    url: string,
    options: RequestInit = {},
    config?: RequestConfig
  ): Promise<T> {
    const fullUrl = url.startsWith('http') ? url : `${this.baseURL}${url}`;
    
    const controller = new AbortController();
    const timeoutId = config?.timeout 
      ? setTimeout(() => controller.abort(), config.timeout)
      : setTimeout(() => controller.abort(), this.defaultTimeout);
    
    let signal: AbortSignal = controller.signal;
    if (config?.signal) {
      if (typeof AbortSignal.any === 'function') {
        signal = AbortSignal.any([controller.signal, config.signal]);
      } else {
        config.signal.addEventListener('abort', () => controller.abort());
        signal = controller.signal;
      }
    }

    try {
      const response = await fetch(fullUrl, {
        ...options,
        headers: this.getHeaders(config),
        signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error: ApiError = new Error(`HTTP error! status: ${response.status}`) as ApiError;
        error.code = response.status;
        error.msg = `HTTP ${response.status}: ${response.statusText}`;
        throw error;
      }

      const result: ApiResponse<T> = await response.json();

      if (result.code !== 0) {
        this.handleErrorCode(result.code, result.msg);
        const error: ApiError = new Error(result.msg || 'Request failed') as ApiError;
        error.code = result.code;
        error.msg = result.msg;
        error.data = result.data;
        throw error;
      }

      return result.data;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error && error.name === 'AbortError') {
        const abortError: ApiError = new Error('Request timeout') as ApiError;
        abortError.code = 408;
        abortError.msg = 'Request timeout';
        throw abortError;
      }
      
      throw error;
    }
  }

  async get<T = unknown>(url: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(url, { method: 'GET' }, config);
  }

  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: RequestConfig
  ): Promise<T> {
    return this.request<T>(
      url,
      {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      },
      config
    );
  }

  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: RequestConfig
  ): Promise<T> {
    return this.request<T>(
      url,
      {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      },
      config
    );
  }

  async delete<T = unknown>(url: string, config?: RequestConfig): Promise<T> {
    return this.request<T>(url, { method: 'DELETE' }, config);
  }

  setAuthToken(token: string): void {
    if (token) {
      this.defaultHeaders['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('auth_token', token);
    } else {
      delete this.defaultHeaders['Authorization'];
      localStorage.removeItem('auth_token');
      sessionStorage.removeItem('auth_token');
    }
  }

  setLanguage(language: string): void {
    if (language) {
      this.defaultHeaders['Accept-Language'] = language;
      localStorage.setItem('language', language);
    } else {
      delete this.defaultHeaders['Accept-Language'];
      localStorage.removeItem('language');
    }
  }

  getLanguage(): string {
    return this.defaultHeaders['Accept-Language'] || 'zh-CN';
  }

  setBaseURL(baseURL: string): void {
    this.baseURL = baseURL;
  }

  setTimeout(timeout: number): void {
    this.defaultTimeout = timeout;
  }
}

export const httpClient = new HttpClient();

