import { isAxiosError } from 'axios';

/** Mensaje que mandó la API, o `fallback` si no mandó ninguno. */
export const apiErrorMessage = (err: unknown, fallback: string): string => {
  const message = (isAxiosError<{ error?: string }>(err) && err.response?.data?.error) || fallback;
  return message.charAt(0).toUpperCase() + message.slice(1);
};
