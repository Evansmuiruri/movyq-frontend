import React, { createContext, useState, useContext, useCallback } from 'react';
import { transactionsAPI, insightsAPI } from '../utils/api';

const TransactionContext = createContext();

export const useTransactions = () => {
  const context = useContext(TransactionContext);
  if (!context) throw new Error('useTransactions must be used within TransactionProvider');
  return context;
};

export const TransactionProvider = ({ children }) => {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadTransactions = useCallback(async (period = 'month') => {
    setLoading(true); setError(null);
    try {
      const [txResponse, summaryResponse, insightsResponse, anomaliesResponse] = await Promise.all([
        transactionsAPI.getAll(),
        transactionsAPI.getSummary(period),
        insightsAPI.getInsights(period),
        insightsAPI.getAnomalies(),
      ]);
      setTransactions(txResponse.data.transactions || []);
      setSummary(summaryResponse.data);
      setInsights(insightsResponse.data.insights || []);
      setAnomalies(anomaliesResponse.data.anomalies || []);
      return { success: true };
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load data');
      return { success: false, error: err.message };
    } finally { setLoading(false); }
  }, []);

  const parseTransaction = useCallback(async (message) => {
    setLoading(true); setError(null);
    try {
      const response = await transactionsAPI.parse(message);
      const newTx = response.data.transaction;
      setTransactions(prev => [newTx, ...prev]);
      return { success: true, transaction: newTx };
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to parse SMS');
      return { success: false, error: err.message };
    } finally { setLoading(false); }
  }, []);

  const updateCategory = useCallback(async (id, category) => {
    try {
      await transactionsAPI.updateCategory(id, category);
      setTransactions(prev => prev.map(tx => tx.id === id ? { ...tx, category } : tx));
      return { success: true };
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update category');
      return { success: false, error: err.message };
    }
  }, []);

  const deleteTransaction = useCallback(async (id) => {
    try {
      await transactionsAPI.delete(id);
      setTransactions(prev => prev.filter(tx => tx.id !== id));
      return { success: true };
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete transaction');
      return { success: false, error: err.message };
    }
  }, []);

  return (
    <TransactionContext.Provider value={{
      transactions, summary, insights, anomalies, loading, error,
      loadTransactions, parseTransaction, updateCategory, deleteTransaction
    }}>
      {children}
    </TransactionContext.Provider>
  );
};