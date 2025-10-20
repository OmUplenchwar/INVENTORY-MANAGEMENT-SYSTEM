import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Alert,
  AlertTitle,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer
} from '@mui/material';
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

const TIMEFRAMES = [
  { key: 'day', label: 'Today', days: 1 },
  { key: 'week', label: 'This Week', days: 7 },
  { key: 'month', label: 'This Month', days: 30 },
  { key: 'year', label: 'This Year', days: 365 },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeframe, setTimeframe] = useState('week');
  const [profitSeries, setProfitSeries] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [netProfit, setNetProfit] = useState(0);

  const sinceDate = useMemo(() => {
    const tf = TIMEFRAMES.find((t) => t.key === timeframe) || TIMEFRAMES[1];
    return new Date(Date.now() - tf.days * 24 * 60 * 60 * 1000);
  }, [timeframe]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');

        // Get current stocks to know which products exist
        const stockResp = await stockService.getStock({ limit: 1000 });
        const stocks = stockResp.stocks || [];

        // Build profit by date and by product using OUT transactions
        const profitByDate = new Map();
        const profitByProduct = new Map();

        for (const s of stocks) {
          const productId = s?.product?._id;
          if (!productId) continue;

          // Get product price/cost
          let productDetail;
          try {
            productDetail = await productService.getProduct(productId);
          } catch (_) {
            continue;
          }
          const unitPrice = productDetail?.price || 0;
          const unitCost = productDetail?.cost || 0;
          const unitProfit = unitPrice - unitCost;

          // Get transactions for product
          let txResp;
          try {
            txResp = await stockService.getStockTransactions(productId, { limit: 500 });
          } catch (_) {
            continue;
          }
          const txs = (txResp.transactions || []).filter((t) => t?.type === 'out' && t?.createdAt);

          for (const t of txs) {
            const created = new Date(t.createdAt);
            if (created < sinceDate) continue;
            const qty = t.quantity || 0;
            const p = unitProfit * qty;
            const key = created.toISOString().slice(0, 10);
            profitByDate.set(key, (profitByDate.get(key) || 0) + p);

            const prodKey = productId;
            const cur = profitByProduct.get(prodKey) || { name: productDetail?.name || s?.product?.name || 'Unknown', profit: 0 };
            cur.profit += p;
            profitByProduct.set(prodKey, cur);
          }
        }

        // Prepare series and top products
        const series = Array.from(profitByDate.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([date, profit]) => ({ date, profit }));
        setProfitSeries(series);
        const total = series.reduce((sum, pt) => sum + pt.profit, 0);
        setNetProfit(total);

        const top = Array.from(profitByProduct.values())
          .sort((a, b) => b.profit - a.profit)
          .slice(0, 5);
        setTopProducts(top);
      } catch (e) {
        setError('Failed to load reports');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [sinceDate]);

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

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Reports</Typography>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Timeframe</InputLabel>
          <Select value={timeframe} label="Timeframe" onChange={(e) => setTimeframe(e.target.value)}>
            {TIMEFRAMES.map((t) => (
              <MenuItem key={t.key} value={t.key}>{t.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Grid container spacing={3}>
        {/* Net Profit Summary */}
        <Grid item xs={12} sm={6} md={3}>
          <Paper sx={{ p: 2 }}>
            <Typography color="textSecondary">Net Profit ({TIMEFRAMES.find(t => t.key === timeframe)?.label})</Typography>
            <Typography variant="h4">{formatCurrency(netProfit)}</Typography>
          </Paper>
        </Grid>

        {/* Net Profit Chart */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Net Profit Over Time</Typography>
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

        {/* Top 5 Products by Profit */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Top 5 Products by Profit</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell align="right">Profit</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {topProducts.map((p, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{p.name}</TableCell>
                      <TableCell align="right">{formatCurrency(p.profit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
