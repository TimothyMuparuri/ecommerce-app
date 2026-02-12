import fs from "fs";
import path from "path";

export interface LogEntry {
  timestamp: string;
  level: "info" | "warn" | "error" | "debug";
  message: string;
  meta?: any;
  stack?: string;
  userId?: number;
  requestId?: string;
  ip?: string;
  userAgent?: string;
}

class Logger {
  private logDir: string;

  constructor() {
    this.logDir = path.join(process.cwd(), "logs");
    this.ensureLogDirectory();
  }

  private ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private formatLogEntry(entry: LogEntry): string {
    return JSON.stringify(entry) + "\n";
  }

  private writeToFile(filename: string, entry: LogEntry) {
    const filePath = path.join(this.logDir, filename);
    const logLine = this.formatLogEntry(entry);

    fs.appendFile(filePath, logLine, (err) => {
      if (err) {
        console.error("Failed to write to log file:", err);
      }
    });
  }

  private createLogEntry(
    level: LogEntry["level"],
    message: string,
    meta?: any,
    error?: Error
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
    };

    if (meta) {
      entry.meta = meta;
    }

    if (error) {
      entry.stack = error.stack;
    }

    return entry;
  }

  info(message: string, meta?: any) {
    const entry = this.createLogEntry("info", message, meta);

    if (process.env.NODE_ENV === "development") {
      console.log(`[INFO] ${message}`, meta || "");
    }

    this.writeToFile("app.log", entry);
  }

  warn(message: string, meta?: any) {
    const entry = this.createLogEntry("warn", message, meta);

    if (process.env.NODE_ENV === "development") {
      console.warn(`[WARN] ${message}`, meta || "");
    }

    this.writeToFile("app.log", entry);
  }

  error(message: string, error?: Error, meta?: any) {
    const entry = this.createLogEntry("error", message, meta, error);

    if (process.env.NODE_ENV === "development") {
      console.error(`[ERROR] ${message}`, error || "", meta || "");
    }

    this.writeToFile("error.log", entry);
    this.writeToFile("app.log", entry);
  }

  debug(message: string, meta?: any) {
    if (process.env.NODE_ENV !== "production") {
      const entry = this.createLogEntry("debug", message, meta);

      console.debug(`[DEBUG] ${message}`, meta || "");
      this.writeToFile("debug.log", entry);
    }
  }

  // Log HTTP requests
  logRequest(req: any, res: any, responseTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "info",
      message: "HTTP Request",
      meta: {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        responseTime: `${responseTime}ms`,
        userAgent: req.get("User-Agent"),
        ip: req.ip || req.connection.remoteAddress,
        userId: req.user?.id,
      },
    };

    this.writeToFile("access.log", entry);
  }

  // Log security events
  logSecurityEvent(event: string, details: any, req?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "warn",
      message: `Security Event: ${event}`,
      meta: {
        ...details,
        ip: req?.ip || req?.connection?.remoteAddress,
        userAgent: req?.get("User-Agent"),
        userId: req?.user?.id,
      },
    };

    this.writeToFile("security.log", entry);
    this.writeToFile("app.log", entry);
  }
}

export const logger = new Logger();
export default logger;
