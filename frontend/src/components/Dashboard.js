import React, { useState, useEffect } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Alert,
  AlertTitle,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  CircularProgress
} from '@mui/material';
import { Warning, Inventory, Business, Assessment, TrendingUp, TrendingDown } from '@mui/icons-material';
import { CurrencyRupee } from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { stockService } from '../services/stockService';
import { productService } from '../services/productService';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [profitSeries, setProfitSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [summary, alerts] = await Promise.all([
          stockService.getDashboardSummary(),
          stockService.getLowStockAlerts()
        ]);
        setDashboardData(summary);
        setLowStockAlerts(alerts.alerts || []);

        // Build profit time series from recent OUT transactions
        const recent = summary?.recentTransactions || [];
        const profitByDate = new Map();
        for (const tx of recent) {
          if (!tx || tx.type !== 'out' || !tx.product?._id) continue;
          try {
            const prod = await productService.getProduct(tx.product._id);
            const unitProfit = (prod.price || 0) - (prod.cost || 0);
            const profit = unitProfit * (tx.quantity || 0);
            const day = tx.createdAt ? new Date(tx.createdAt).toISOString().slice(0,10) : 'unknown';
            profitByDate.set(day, (profitByDate.get(day) || 0) + profit);
          } catch {}
        }
        const series = Array.from(profitByDate.entries())
          .sort((a,b) => a[0].localeCompare(b[0]))
          .map(([date, profit]) => ({ date, profit }));
        setProfitSeries(series);
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error">
        <AlertTitle>Error</AlertTitle>
        {error}
      </Alert>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount ?? 0);
  };

  // profitSeries is calculated from recent transactions

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      
      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Inventory color="primary" sx={{ mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Total Products
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.totalProducts || 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <CurrencyRupee color="success" sx={{ mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Stock Value
                  </Typography>
                  <Typography variant="h4">
                    {formatCurrency(dashboardData?.totalStockValue || 0)}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Warning color="warning" sx={{ mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Low Stock Items
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.lowStockCount || 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Business color="info" sx={{ mr: 2 }} />
                <Box>
                  <Typography color="textSecondary" gutterBottom>
                    Active Suppliers
                  </Typography>
                  <Typography variant="h4">
                    {dashboardData?.activeSuppliers || 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Net Profit Chart */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Net Profit
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={profitSeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="profit" stroke="#2e7d32" name="Profit" />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Low Stock Alerts */}
        {lowStockAlerts.filter(a => !!a?.product).length > 0 && (
          <Grid item xs={12}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom color="warning.main">
                <Warning sx={{ mr: 1, verticalAlign: 'middle' }} />
                Low Stock Alerts
              </Typography>
              <List>
                {lowStockAlerts
                  .filter(alert => !!alert?.product)
                  .slice(0, 5)
                  .map((alert, index) => (
                  <ListItem key={index}>
                    <ListItemIcon>
                      <Warning color="warning" />
                    </ListItemIcon>
                    <ListItemText
                      primary={alert.product?.name || 'Unknown product'}
                      secondary={`Current: ${alert.currentStock ?? 0} ${alert.unit ?? ''} | Min: ${alert.minStockLevel ?? 0} ${alert.unit ?? ''}`}
                    />
                    <Chip
                      label={alert.alertLevel || 'warning'}
                      color={alert.alertLevel === 'critical' ? 'error' : 'warning'}
                      size="small"
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>
        )}

        {/* Recent Transactions */}
        {dashboardData?.recentTransactions && dashboardData.recentTransactions.filter(t => !!t?.product).length > 0 && (
          <Grid item xs={12}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Recent Stock Transactions
              </Typography>
              <List>
                {dashboardData.recentTransactions
                  .filter(transaction => !!transaction?.product)
                  .map((transaction, index) => (
                  <ListItem key={index}>
                    <ListItemIcon>
                      {transaction.type === 'in' ? (
                        <TrendingUp color="success" />
                      ) : (
                        <TrendingDown color="error" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={`${transaction.product?.name || 'Unknown product'} - ${transaction.quantity ?? 0} ${transaction.product?.unit || ''}`}
                      secondary={`${(transaction.type || '').toUpperCase()} - ${transaction.reason || ''} ${transaction.user?.name ? `by ${transaction.user.name}` : ''}`}
                    />
                    <Typography variant="caption" color="textSecondary">
                      {transaction.createdAt ? new Date(transaction.createdAt).toLocaleDateString() : ''}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}

export default Dashboard;
