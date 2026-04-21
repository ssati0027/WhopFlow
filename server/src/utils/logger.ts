// =============================================
// Structured Logger for WhopFlow
// =============================================

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'success';

const COLORS: Record<LogLevel, string> = {
  info: '\x1b[36m',    // Cyan
  warn: '\x1b[33m',    // Yellow
  error: '\x1b[31m',   // Red
  debug: '\x1b[90m',   // Gray
  success: '\x1b[32m', // Green
};

const ICONS: Record<LogLevel, string> = {
  info: 'ℹ',
  warn: '⚠',
  error: '✖',
  debug: '🔍',
  success: '✔',
};

const RESET = '\x1b[0m';

function formatMessage(level: LogLevel, module: string, message: string, data?: any): string {
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const color = COLORS[level];
  const icon = ICONS[level];
  const base = `${color}${icon} [${timestamp}] [${module}] ${message}${RESET}`;
  if (data) {
    return `${base}\n${color}  └─ ${JSON.stringify(data, null, 2)}${RESET}`;
  }
  return base;
}

export function createLogger(module: string) {
  return {
    info: (message: string, data?: any) => console.log(formatMessage('info', module, message, data)),
    warn: (message: string, data?: any) => console.warn(formatMessage('warn', module, message, data)),
    error: (message: string, data?: any) => console.error(formatMessage('error', module, message, data)),
    debug: (message: string, data?: any) => {
      if (process.env.NODE_ENV !== 'production') {
        console.log(formatMessage('debug', module, message, data));
      }
    },
    success: (message: string, data?: any) => console.log(formatMessage('success', module, message, data)),
  };
}

// Log automation actions to database
export async function logAutomation(
  supabase: any,
  userId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, any> = {},
  status: 'success' | 'error' | 'warning' = 'success',
  errorMessage?: string
) {
  try {
    await supabase.from('automation_logs').insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      status,
      error_message: errorMessage,
    });
  } catch (err) {
    console.error('Failed to write automation log:', err);
  }
}
