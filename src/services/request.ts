import i18n from '../i18n/config';

/**
 * 统一 API 响应结构
 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  success: boolean;
}

/**
 * 请求配置
 */
export interface RequestConfig extends RequestInit {
  timeout?: number;
  skipAuth?: boolean;
  skipErrorHandler?: boolean;
}

/**
 * API 错误类
 */
export class ApiError extends Error {
  code: number;
  data?: unknown;

  constructor(code: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.data = data;
  }
}

/**
 * 可枚举的错误码
 */
export enum ErrorCode {
  // 成功
  SUCCESS = 0,

  // 客户端错误 (1xxx)
  INVALID_PARAMS = 1001,
  MISSING_PARAMS = 1002,
  INVALID_REQUEST = 1003,

  // 认证/授权错误 (2xxx)
  UNAUTHORIZED = 2001,
  TOKEN_EXPIRED = 2002,
  TOKEN_INVALID = 2003,
  FORBIDDEN = 2004,
  PERMISSION_DENIED = 2005,

  // 业务错误 (3xxx)
  RESOURCE_NOT_FOUND = 3001,
  RESOURCE_ALREADY_EXISTS = 3002,
  OPERATION_FAILED = 3003,
  QUOTA_EXCEEDED = 3004,

  // 服务器错误 (5xxx)
  INTERNAL_ERROR = 5000,
  SERVICE_UNAVAILABLE = 5001,
  GATEWAY_TIMEOUT = 5002,

  // 网络错误 (6xxx)
  NETWORK_ERROR = 6001,
  TIMEOUT = 6002,
  REQUEST_CANCELLED = 6003,
}

/**
 * 错误码对应的默认消息（中英文）
 */
const ERROR_MESSAGES: Record<ErrorCode, { zh: string; en: string }> = {
  [ErrorCode.SUCCESS]: { zh: '成功', en: 'Success' },
  [ErrorCode.INVALID_PARAMS]: { zh: '参数无效', en: 'Invalid parameters' },
  [ErrorCode.MISSING_PARAMS]: { zh: '缺少必需参数', en: 'Missing required parameters' },
  [ErrorCode.INVALID_REQUEST]: { zh: '请求无效', en: 'Invalid request' },
  [ErrorCode.UNAUTHORIZED]: { zh: '未登录或登录已过期', en: 'Unauthorized or session expired' },
  [ErrorCode.TOKEN_EXPIRED]: { zh: '登录已过期，请重新登录', en: 'Token expired, please login again' },
  [ErrorCode.TOKEN_INVALID]: { zh: '登录凭证无效', en: 'Invalid token' },
  [ErrorCode.FORBIDDEN]: { zh: '访问被拒绝', en: 'Access forbidden' },
  [ErrorCode.PERMISSION_DENIED]: { zh: '没有权限执行此操作', en: 'Permission denied' },
  [ErrorCode.RESOURCE_NOT_FOUND]: { zh: '资源不存在', en: 'Resource not found' },
  [ErrorCode.RESOURCE_ALREADY_EXISTS]: { zh: '资源已存在', en: 'Resource already exists' },
  [ErrorCode.OPERATION_FAILED]: { zh: '操作失败', en: 'Operation failed' },
  [ErrorCode.QUOTA_EXCEEDED]: { zh: '超出配额限制', en: 'Quota exceeded' },
  [ErrorCode.INTERNAL_ERROR]: { zh: '服务器内部错误', en: 'Internal server error' },
  [ErrorCode.SERVICE_UNAVAILABLE]: { zh: '服务暂时不可用', en: 'Service unavailable' },
  [ErrorCode.GATEWAY_TIMEOUT]: { zh: '网关超时', en: 'Gateway timeout' },
  [ErrorCode.NETWORK_ERROR]: { zh: '网络错误', en: 'Network error' },
  [ErrorCode.TIMEOUT]: { zh: '请求超时', en: 'Request timeout' },
  [ErrorCode.REQUEST_CANCELLED]: { zh: '请求已取消', en: 'Request cancelled' },
};

/**
 * 获取错误码对应的默认消息
 */
function getErrorMessage(code: ErrorCode, language: string = 'zh'): string {
  const messages = ERROR_MESSAGES[code];
  if (!messages) {
    return language === 'zh' ? '未知错误' : 'Unknown error';
  }
  return language.startsWith('zh') ? messages.zh : messages.en;
}

/**
 * HTTP 请求客户端类
 */
class Request {
  private baseURL: string;
  private defaultTimeout: number = 30000;
  private pendingRequests: Map<string, AbortController> = new Map();

  constructor() {
    this.baseURL = this.getBaseURL();
  }

  /**
   * 获取基础 URL
   */
  private getBaseURL(): string {
    const env = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env;
    return env?.VITE_API_URL || '';
  }

  /**
   * 获取认证 Token
   */
  private getAuthToken(): string | null {
    return localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  }

  /**
   * 设置认证 Token
   */
  public setAuthToken(token: string): void {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
      sessionStorage.removeItem('auth_token');
    }
  }

  /**
   * 清除认证 Token
   */
  public clearAuthToken(): void {
    localStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_token');
  }

  /**
   * 获取当前语言
   */
  private getLanguage(): string {
    return i18n.language || 'zh';
  }

  /**
   * 构建请求头
   */
  private buildHeaders(config?: RequestConfig): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept-Language': this.getLanguage(),
    };

    // 添加认证 Token
    if (!config?.skipAuth) {
      const token = this.getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    // 合并自定义 headers
    if (config?.headers) {
      Object.assign(headers, config.headers);
    }

    return headers;
  }

  /**
   * 处理认证错误
   */
  private handleAuthError(code: ErrorCode): void {
    if (
      code === ErrorCode.UNAUTHORIZED ||
      code === ErrorCode.TOKEN_EXPIRED ||
      code === ErrorCode.TOKEN_INVALID
    ) {
      // 清除 Token
      this.clearAuthToken();

      // 跳转到登录页（如果不在登录页）
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
  }

  /**
   * 处理业务错误码
   */
  private handleErrorCode(code: ErrorCode, message: string): void {
    // 处理认证相关错误
    this.handleAuthError(code);

    // 根据错误码进行其他统一处理
    switch (code) {
      case ErrorCode.FORBIDDEN:
      case ErrorCode.PERMISSION_DENIED:
        console.warn('Permission denied:', message);
        break;

      case ErrorCode.SERVICE_UNAVAILABLE:
        console.error('Service unavailable:', message);
        // 可以显示全局提示
        break;

      case ErrorCode.QUOTA_EXCEEDED:
        console.warn('Quota exceeded:', message);
        // 可以显示配额提示
        break;

      default:
        break;
    }
  }

  /**
   * 构建 URL 查询参数
   */
  private buildQueryString(params: Record<string, any>): string {
    const searchParams = new URLSearchParams();
    Object.keys(params).forEach((key) => {
      const value = params[key];
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach((item) => searchParams.append(key, String(item)));
        } else {
          searchParams.append(key, String(value));
        }
      }
    });
    return searchParams.toString();
  }

  /**
   * 生成请求唯一标识
   */
  private generateRequestKey(url: string, config?: RequestConfig): string {
    return `${config?.method || 'GET'}_${url}_${JSON.stringify(config?.body || {})}`;
  }

  /**
   * 取消请求
   */
  public cancelRequest(url: string, config?: RequestConfig): void {
    const key = this.generateRequestKey(url, config);
    const controller = this.pendingRequests.get(key);
    if (controller) {
      controller.abort();
      this.pendingRequests.delete(key);
    }
  }

  /**
   * 取消所有请求
   */
  public cancelAllRequests(): void {
    this.pendingRequests.forEach((controller) => controller.abort());
    this.pendingRequests.clear();
  }

  /**
   * 核心请求方法
   */
  private async request<T = any>(
    url: string,
    config?: RequestConfig
  ): Promise<T> {
    // 构建完整 URL
    const fullUrl = url.startsWith('http') ? url : `${this.baseURL}${url}`;

    // 创建 AbortController
    const controller = new AbortController();
    const requestKey = this.generateRequestKey(url, config);
    this.pendingRequests.set(requestKey, controller);

    // 设置超时
    const timeout = config?.timeout || this.defaultTimeout;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeout);

    try {
      // 发起请求
      const response = await fetch(fullUrl, {
        ...config,
        headers: this.buildHeaders(config),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      this.pendingRequests.delete(requestKey);

      // HTTP 状态码检查
      if (!response.ok) {
        // 将 HTTP 状态码映射到业务错误码
        let errorCode = ErrorCode.INTERNAL_ERROR;
        if (response.status === 401) {
          errorCode = ErrorCode.UNAUTHORIZED;
        } else if (response.status === 403) {
          errorCode = ErrorCode.FORBIDDEN;
        } else if (response.status === 404) {
          errorCode = ErrorCode.RESOURCE_NOT_FOUND;
        } else if (response.status === 503) {
          errorCode = ErrorCode.SERVICE_UNAVAILABLE;
        } else if (response.status === 504) {
          errorCode = ErrorCode.GATEWAY_TIMEOUT;
        }

        const errorMessage = getErrorMessage(errorCode, this.getLanguage());
        throw new ApiError(errorCode, errorMessage);
      }

      // 解析响应
      const result: ApiResponse<T> = await response.json();

      // 业务成功判断（HTTP 200 且业务 code 正确）
      if (result.success && result.code === ErrorCode.SUCCESS) {
        return result.data;
      }

      // 业务失败
      const errorCode = result.code as ErrorCode;
      const errorMessage = result.message || getErrorMessage(errorCode, this.getLanguage());

      // 统一处理错误码
      if (!config?.skipErrorHandler) {
        this.handleErrorCode(errorCode, errorMessage);
      }

      throw new ApiError(errorCode, errorMessage, result.data);
    } catch (error) {
      clearTimeout(timeoutId);
      this.pendingRequests.delete(requestKey);

      // 处理已知错误
      if (error instanceof ApiError) {
        throw error;
      }

      // 处理取消请求
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError(
          ErrorCode.REQUEST_CANCELLED,
          getErrorMessage(ErrorCode.REQUEST_CANCELLED, this.getLanguage())
        );
      }

      // 处理网络错误
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new ApiError(
          ErrorCode.NETWORK_ERROR,
          getErrorMessage(ErrorCode.NETWORK_ERROR, this.getLanguage())
        );
      }

      // 其他未知错误
      throw new ApiError(
        ErrorCode.INTERNAL_ERROR,
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }

  /**
   * GET 请求
   */
  public get<T = any>(url: string, params?: Record<string, any>, config?: RequestConfig): Promise<T> {
    let fullUrl = url;

    // 如果有查询参数，构建查询字符串
    if (params && Object.keys(params).length > 0) {
      const queryString = this.buildQueryString(params);
      fullUrl = `${url}${url.includes('?') ? '&' : '?'}${queryString}`;
    }

    return this.request<T>(fullUrl, {
      ...config,
      method: 'GET',
    });
  }

  /**
   * POST 请求
   */
  public post<T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(url, {
      ...config,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * PUT 请求
   */
  public put<T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(url, {
      ...config,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * DELETE 请求
   */
  public delete<T = any>(url: string, params?: Record<string, any>, config?: RequestConfig): Promise<T> {
    let fullUrl = url;

    // 如果有查询参数，构建查询字符串
    if (params && Object.keys(params).length > 0) {
      const queryString = this.buildQueryString(params);
      fullUrl = `${url}${url.includes('?') ? '&' : '?'}${queryString}`;
    }

    return this.request<T>(fullUrl, {
      ...config,
      method: 'DELETE',
    });
  }

  /**
   * PATCH 请求
   */
  public patch<T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> {
    return this.request<T>(url, {
      ...config,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * 文件上传
   */
  public upload<T = any>(
    url: string,
    formData: FormData,
    config?: RequestConfig
  ): Promise<T> {
    // 移除 Content-Type，让浏览器自动设置 multipart/form-data 边界
    const headers = { ...config?.headers };
    delete (headers as any)['Content-Type'];

    return this.request<T>(url, {
      ...config,
      method: 'POST',
      headers,
      body: formData,
    });
  }

  /**
   * 设置基础 URL
   */
  public setBaseURL(baseURL: string): void {
    this.baseURL = baseURL;
  }

  /**
   * 设置默认超时时间
   */
  public setTimeout(timeout: number): void {
    this.defaultTimeout = timeout;
  }
}

// 导出单例
export const request = new Request();

// 导出便捷方法
export const { get, post, put, patch, delete: del, upload } = request;
