import { isAxiosError } from "axios";

export const getAuthErrorMessage = (error: unknown, fallback: string) => {
  if (!isAxiosError<{ message?: unknown }>(error)) {
    return fallback;
  }

  const message = error.response?.data?.message;
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message)) {
    return message.join(", ");
  }
  return fallback;
};
