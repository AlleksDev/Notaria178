import { useState, useEffect, useCallback } from 'react';
import { auditApi } from '../api/auditApi';
import { timeframeToDateRange } from '../../../utils/dateUtils';
import type { PaginatedAuditLogs, AuditMetricsResponse } from '../types';

export type AuditTab = 'usuarios' | 'trabajos' | 'libros';

const ENTITIES: Record<AuditTab, string> = { usuarios: 'USER', trabajos: 'WORK', libros: 'BOOK' };

interface UseAuditHistoryReturn {
  timelineData: PaginatedAuditLogs | null;
  metricsData: AuditMetricsResponse | null;
  isLoading: boolean;
  error: string | null;
  page: number;
  setPage: (page: number) => void;
  activeTab: AuditTab;
  setActiveTab: (tab: AuditTab) => void;
  timeframe: string;
  setTimeframe: (timeframe: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  fetchData: () => Promise<void>;
  totalPages: number;
}

export const useAuditHistory = (itemsPerPage: number = 20): UseAuditHistoryReturn => {
  const [activeTab, setActiveTab] = useState<AuditTab>('usuarios');
  const [page, setPage] = useState<number>(1);
  const [timeframe, setTimeframe] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  const [timelineData, setTimelineData] = useState<PaginatedAuditLogs | null>(null);
  const [metricsData, setMetricsData] = useState<AuditMetricsResponse | null>(null);
  
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Reset page when tab changes
  const handleSetActiveTab = useCallback((tab: AuditTab) => {
    setActiveTab(tab);
    setPage(1);
  }, []);

  const handleSetTimeframe = useCallback((value: string) => {
    setTimeframe(value);
    setPage(1);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const validPage = Math.max(1, page);
      const offset = (validPage - 1) * itemsPerPage;

      const entityFilter = ENTITIES[activeTab];
      const range = timeframeToDateRange(timeframe);
      
      const [timeline, metrics] = await Promise.all([
        auditApi.getTimelineActivity({ limit: itemsPerPage, offset, entity: entityFilter, ...range }),
        auditApi.getAuditMetrics(range.start_date, range.end_date)
      ]);

      setTimelineData(timeline);
      setMetricsData(metrics);
    } catch (err: any) {
      console.error('Error fetching audit history:', err);
      setError(err.message || 'Error al cargar el historial de auditoría');
    } finally {
      setIsLoading(false);
    }
  }, [page, itemsPerPage, activeTab, timeframe]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalPages = timelineData ? Math.max(1, Math.ceil(timelineData.total / itemsPerPage)) : 1;

  return {
    timelineData,
    metricsData,
    isLoading,
    error,
    page,
    setPage,
    activeTab,
    setActiveTab: handleSetActiveTab,
    timeframe,
    setTimeframe: handleSetTimeframe,
    searchTerm,
    setSearchTerm,
    fetchData,
    totalPages
  };
};
