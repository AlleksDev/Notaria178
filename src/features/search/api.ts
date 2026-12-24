import { api } from '../../config/axios';
import type { SearchParams, SearchPerson, SearchResult } from './types';

export const searchArchive = async (params: SearchParams, signal?: AbortSignal): Promise<SearchResult> =>
  (await api.get<SearchResult>('/search', { params, signal })).data;

export const requestSearchAccess = () => api.post('/search/access-request');

export const getSearchPeople = async (): Promise<SearchPerson[]> =>
  (await api.get<{ data: SearchPerson[] }>('/search/access')).data.data;

export const setSearchAccess = (userId: string, allowed: boolean) =>
  api.put(`/search/access/${encodeURIComponent(userId)}`, { allowed });
