/**
 * Frontend Logger Utility
 * Simple logging utility for frontend with different log levels
 */

enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

class Logger {
  private isDev = import.meta.env.MODE === 'development';
  private logLevel = import.meta.env.MODE === 'development' ? LogLevel.DEBUG : LogLevel.WARN;

  private formatMessage(level: string, message: string, ...args: any[]): void {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `[${timestamp}] [${level}]`;
    
    if (args.length > 0) {
      console.log(`${prefix} ${message}`, ...args);
    } else {
      console.log(`${prefix} ${message}`);
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.DEBUG) {
      this.formatMessage('DEBUG', `🐛 ${message}`, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.INFO) {
      this.formatMessage('INFO', `ℹ️  ${message}`, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.WARN) {
      this.formatMessage('WARN', `⚠️  ${message}`, ...args);
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.ERROR) {
      this.formatMessage('ERROR', `❌ ${message}`, ...args);
    }
  }

  // API request/response logging
  api = {
    request: (method: string, url: string, data?: any) => {
      this.debug(`API Request: ${method.toUpperCase()} ${url}`, data);
    },
    
    response: (method: string, url: string, status: number, data?: any) => {
      if (status >= 200 && status < 300) {
        this.debug(`API Response: ${method.toUpperCase()} ${url} - ${status}`, data);
      } else {
        this.warn(`API Response: ${method.toUpperCase()} ${url} - ${status}`, data);
      }
    },
    
    error: (method: string, url: string, error: any) => {
      this.error(`API Error: ${method.toUpperCase()} ${url}`, error);
    }
  };

  // Auth logging
  auth = {
    login: (username: string, success: boolean) => {
      if (success) {
        this.info(`User logged in: ${username}`);
      } else {
        this.warn(`Login failed for: ${username}`);
      }
    },
    
    logout: () => {
      this.info('User logged out');
    },
    
    tokenRefresh: (success: boolean) => {
      if (success) {
        this.debug('Token refreshed successfully');
      } else {
        this.warn('Token refresh failed');
      }
    }
  };

  // Component lifecycle logging
  component = {
    mount: (componentName: string) => {
      this.debug(`Component mounted: ${componentName}`);
    },
    
    unmount: (componentName: string) => {
      this.debug(`Component unmounted: ${componentName}`);
    },
    
    error: (componentName: string, error: any) => {
      this.error(`Component error in ${componentName}`, error);
    }
  };

  // Navigation logging
  navigation = {
    to: (path: string) => {
      this.debug(`Navigating to: ${path}`);
    }
  };

  // Performance logging
  performance = {
    start: (operation: string): number => {
      const startTime = performance.now();
      this.debug(`Performance: Starting ${operation}`);
      return startTime;
    },
    
    end: (operation: string, startTime: number) => {
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);
      this.debug(`Performance: ${operation} completed in ${duration}ms`);
    }
  };
}

// Export singleton instance
export const logger = new Logger();

// Export for easier usage
export default logger;
