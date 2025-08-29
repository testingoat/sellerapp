import {Alert} from 'react-native';
import {useNotificationStore} from '../state/notificationStore';

export enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_ERROR = 'API_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  BUSINESS_LOGIC_ERROR = 'BUSINESS_LOGIC_ERROR',
  FCM_ERROR = 'FCM_ERROR',
  SOCKET_ERROR = 'SOCKET_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface AppError {
  type: ErrorType;
  message: string;
  originalError?: any;
  context?: string;
  timestamp: string;
  shouldShowToUser: boolean;
  shouldLog: boolean;
  retryable: boolean;
}

class ErrorHandlingService {
  private errorLog: AppError[] = [];
  private maxErrorLogSize = 100;

  handleError(
    error: any,
    type: ErrorType = ErrorType.UNKNOWN_ERROR,
    context?: string,
    shouldShowToUser: boolean = true
  ): AppError {
    const appError: AppError = {
      type,
      message: this.getErrorMessage(error, type),
      originalError: error,
      context,
      timestamp: new Date().toISOString(),
      shouldShowToUser,
      shouldLog: true,
      retryable: this.isRetryableError(type, error),
    };

    // Log the error
    if (appError.shouldLog) {
      this.logError(appError);
    }

    // Show error to user if appropriate
    if (appError.shouldShowToUser) {
      this.showErrorToUser(appError);
    }

    // Add to notification center for critical errors
    if (this.shouldAddToNotifications(appError)) {
      this.addErrorToNotifications(appError);
    }

    return appError;
  }

  private getErrorMessage(error: any, type: ErrorType): string {
    // Extract meaningful error messages
    if (error?.response?.data?.message) {
      return error.response.data.message;
    }

    if (error?.message) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    // Default messages by error type
    switch (type) {
      case ErrorType.NETWORK_ERROR:
        return 'Network connection error. Please check your internet connection.';
      case ErrorType.API_ERROR:
        return 'Server error occurred. Please try again later.';
      case ErrorType.AUTHENTICATION_ERROR:
        return 'Authentication failed. Please log in again.';
      case ErrorType.VALIDATION_ERROR:
        return 'Invalid input provided. Please check your data.';
      case ErrorType.BUSINESS_LOGIC_ERROR:
        return 'Business operation failed. Please contact support.';
      case ErrorType.FCM_ERROR:
        return 'Notification service error. Notifications may not work properly.';
      case ErrorType.SOCKET_ERROR:
        return 'Real-time connection error. Some features may be delayed.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  }

  private isRetryableError(type: ErrorType, error: any): boolean {
    // Network and temporary errors are usually retryable
    if (type === ErrorType.NETWORK_ERROR) return true;
    if (type === ErrorType.SOCKET_ERROR) return true;
    
    // Some API errors are retryable (5xx status codes)
    if (type === ErrorType.API_ERROR) {
      const status = error?.response?.status;
      return status >= 500 && status < 600;
    }

    // Authentication and validation errors are not retryable
    if (type === ErrorType.AUTHENTICATION_ERROR) return false;
    if (type === ErrorType.VALIDATION_ERROR) return false;

    return false;
  }

  private logError(appError: AppError): void {
    // Console logging with context
    console.error(`🚨 ${appError.type}:`, {
      message: appError.message,
      context: appError.context,
      timestamp: appError.timestamp,
      originalError: appError.originalError,
    });

    // Add to error log
    this.errorLog.unshift(appError);
    
    // Maintain log size
    if (this.errorLog.length > this.maxErrorLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxErrorLogSize);
    }

    // TODO: Send to crash reporting service in production
    // crashlytics().recordError(appError.originalError);
  }

  private showErrorToUser(appError: AppError): void {
    const title = this.getErrorTitle(appError.type);
    const message = appError.message;
    
    const buttons = [
      {text: 'OK', style: 'default' as const},
    ];

    // Add retry button for retryable errors
    if (appError.retryable && appError.context) {
      buttons.unshift({
        text: 'Retry',
        style: 'default' as const,
      });
    }

    Alert.alert(title, message, buttons);
  }

  private getErrorTitle(type: ErrorType): string {
    switch (type) {
      case ErrorType.NETWORK_ERROR:
        return 'Connection Error';
      case ErrorType.API_ERROR:
        return 'Server Error';
      case ErrorType.AUTHENTICATION_ERROR:
        return 'Authentication Required';
      case ErrorType.VALIDATION_ERROR:
        return 'Invalid Input';
      case ErrorType.BUSINESS_LOGIC_ERROR:
        return 'Operation Failed';
      case ErrorType.FCM_ERROR:
        return 'Notification Error';
      case ErrorType.SOCKET_ERROR:
        return 'Connection Issue';
      default:
        return 'Error';
    }
  }

  private shouldAddToNotifications(appError: AppError): boolean {
    // Add critical errors to notification center
    const criticalErrors = [
      ErrorType.AUTHENTICATION_ERROR,
      ErrorType.BUSINESS_LOGIC_ERROR,
      ErrorType.API_ERROR,
    ];

    return criticalErrors.includes(appError.type);
  }

  private addErrorToNotifications(appError: AppError): void {
    try {
      const {addNotification} = useNotificationStore.getState();
      addNotification({
        type: 'general',
        title: this.getErrorTitle(appError.type),
        body: appError.message,
        data: {
          errorType: appError.type,
          context: appError.context,
          timestamp: appError.timestamp,
        },
      });
    } catch (error) {
      console.error('Failed to add error to notifications:', error);
    }
  }

  private handleRetry(appError: AppError): void {
    console.log('🔄 Retrying operation:', appError.context);
    // TODO: Implement retry logic based on context
    // This would need to be connected to the original operation
  }

  // Network error handling
  handleNetworkError(error: any, context?: string): AppError {
    return this.handleError(error, ErrorType.NETWORK_ERROR, context);
  }

  // API error handling
  handleApiError(error: any, context?: string): AppError {
    const status = error?.response?.status;
    
    if (status === 401 || status === 403) {
      return this.handleError(error, ErrorType.AUTHENTICATION_ERROR, context);
    }
    
    if (status >= 400 && status < 500) {
      return this.handleError(error, ErrorType.VALIDATION_ERROR, context);
    }

    return this.handleError(error, ErrorType.API_ERROR, context);
  }

  // Business logic error handling
  handleBusinessError(message: string, context?: string): AppError {
    return this.handleError(
      new Error(message),
      ErrorType.BUSINESS_LOGIC_ERROR,
      context
    );
  }

  // FCM error handling
  handleFCMError(error: any, context?: string): AppError {
    return this.handleError(error, ErrorType.FCM_ERROR, context, false);
  }

  // Socket error handling
  handleSocketError(error: any, context?: string): AppError {
    return this.handleError(error, ErrorType.SOCKET_ERROR, context, false);
  }

  // Validation error handling
  handleValidationError(message: string, context?: string): AppError {
    return this.handleError(
      new Error(message),
      ErrorType.VALIDATION_ERROR,
      context
    );
  }

  // Get error log for debugging
  getErrorLog(): AppError[] {
    return [...this.errorLog];
  }

  // Clear error log
  clearErrorLog(): void {
    this.errorLog = [];
  }

  // Get error statistics
  getErrorStats(): {
    total: number;
    byType: Record<ErrorType, number>;
    recent: AppError[];
  } {
    const byType = {} as Record<ErrorType, number>;
    
    Object.values(ErrorType).forEach(type => {
      byType[type] = 0;
    });

    this.errorLog.forEach(error => {
      byType[error.type]++;
    });

    return {
      total: this.errorLog.length,
      byType,
      recent: this.errorLog.slice(0, 10),
    };
  }
}

export const errorHandler = new ErrorHandlingService();

// Global error boundary helper
export const withErrorBoundary = <T extends any[]>(
  fn: (...args: T) => any,
  context?: string
) => {
  return async (...args: T) => {
    try {
      return await fn(...args);
    } catch (error) {
      errorHandler.handleError(error, ErrorType.UNKNOWN_ERROR, context);
      throw error; // Re-throw to maintain error flow
    }
  };
};