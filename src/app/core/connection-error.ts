/** Whether an error message is the browser saying it couldn't reach the server (Chrome, Firefox, Safari). */
export function isConnectionError(message: string): boolean {
  return /failed to fetch|networkerror|load failed|fetch failed/i.test(message);
}
