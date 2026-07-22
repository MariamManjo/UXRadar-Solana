export type RetryOptions = {
  attempts?: number;
  baseDelayMs?: number;
  label?: string;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number) => void;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isTransientError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

  return (
    message.includes("timeout") ||
    message.includes("net::") ||
    message.includes("navigation") ||
    message.includes("target closed") ||
    message.includes("connection") ||
    message.includes("aborted") ||
    message.includes("execution context was destroyed") ||
    message.includes("frame was detached") ||
    message.includes("ns_error") ||
    message.includes("err_aborted")
  );
}

/** Retry transient async failures with exponential backoff. */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const attempts = options.attempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 400;
  const shouldRetry = options.shouldRetry ?? isTransientError;

  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt >= attempts || !shouldRetry(error, attempt)) {
        throw error;
      }
      options.onRetry?.(error, attempt);
      await sleep(baseDelayMs * attempt);
    }
  }

  throw lastError;
}
