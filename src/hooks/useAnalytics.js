import { useState, useCallback } from 'react';
import api from '../utils/api';

export const useAnalytics = () => {
    const [loading, setLoading] = useState(false);
    const [trends, setTrends] = useState(null);
    const [simulation, setSimulation] = useState(null);
    const [error, setError] = useState(null);
    
    const getSpendingTrends = useCallback(async (module = 'personal', period = 'month') => {
        setLoading(true);
        setError(null);
        try {
            const response = await api.get('/analytics/spending-trends', {
                params: { module, period }
            });
            setTrends(response.data);
            return response.data;
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to get spending trends');
            return null;
        } finally {
            setLoading(false);
        }
    }, []);
    
    const runSimulation = useCallback(async (data) => {
        setLoading(true);
        setError(null);
        try {
            const response = await api.post('/analytics/simulate', data);
            setSimulation(response.data);
            return response.data;
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to run simulation');
            return null;
        } finally {
            setLoading(false);
        }
    }, []);
    
    return {
        loading,
        trends,
        simulation,
        error,
        getSpendingTrends,
        runSimulation
    };
};