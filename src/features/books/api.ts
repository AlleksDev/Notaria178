import { api } from '../../config/axios';
import type { Book, BookDetail, BookForm, NextPlace, PlaceForm } from './types';

const path = (id: string) => `/books/${encodeURIComponent(id)}`;
const place = (workId: string) => `/books/works/${encodeURIComponent(workId)}`;

export const getBooks = async (): Promise<Book[]> => (await api.get<{ data: Book[] }>('/books')).data.data;

export const getBook = async (id: string): Promise<BookDetail> =>
  (await api.get<{ data: BookDetail }>(path(id))).data.data;

/** El número y los folios que siguen en el libro para esa escritura. */
export const getNextPlace = async (bookId: string, workId: string): Promise<NextPlace> =>
  (await api.get<{ data: NextPlace }>(`${path(bookId)}/next`, { params: { work_id: workId } })).data.data;

export const openBook = (form: BookForm) => api.post('/books', form);
export const updateBook = (id: string, form: BookForm) => api.patch(path(id), form);
export const deleteBook = (id: string) => api.delete(path(id));
export const reopenBook = (id: string) => api.post(`${path(id)}/reopen`);

/** Devuelve cuántas escrituras apartadas se quedaron sin lugar. */
export const closeBook = async (id: string, closedOn: string): Promise<number> =>
  (await api.post<{ data: { released: number } }>(`${path(id)}/close`, { closed_on: closedOn })).data.data.released;

export const placeWork = (workId: string, form: PlaceForm) => api.put(place(workId), form);
export const removeWork = (workId: string) => api.delete(place(workId));
