import { isAxiosError } from "axios";

interface ApiErrorBody {
  error?: string;
  response?: { message?: string; validation?: { body?: { message?: string } } };
}

export function getErrorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    return (
      body?.response?.validation?.body?.message ??
      body?.response?.message ??
      body?.error ??
      error.message
    );
  }
  return "Something went wrong. Please try again.";
}
