type LogContext = Record<string, unknown>;

function write(method: "debug" | "info" | "warn" | "error", message: string, context?: LogContext) {
  if (method !== "error" && !import.meta.env.DEV) {
    return;
  }

  const payload = context ? [message, context] : [message];
  console[method](...payload);
}

export const logger = {
  debug: (message: string, context?: LogContext) => write("debug", message, context),
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  error: (message: string, context?: LogContext) => write("error", message, context),
};
