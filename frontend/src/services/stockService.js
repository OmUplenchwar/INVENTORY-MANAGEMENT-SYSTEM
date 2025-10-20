import api from './api';

export const stockService = {
  getStock: async (params = {}) => {
    const response = await api.get('/stock', { params });
    return response.data;
  },

  getProductStock: async (productId) => {
    const response = await api.get(`/stock/product/${productId}`);
    return response.data;
  },

  adjustStock: async (stockData) => {
    const response = await api.post('/stock/adjust', stockData);
    return response.data;
  },

  getStockTransactions: async (productId, params = {}) => {
    const response = await api.get(`/stock/transactions/${productId}`, { params });
    return response.data;
  },

  getLowStockAlerts: async () => {
    const response = await api.get('/stock/alerts/low-stock');
    return response.data;
  },

  getDashboardSummary: async () => {
    const response = await api.get('/stock/dashboard/summary');
    return response.data;
  }
};
