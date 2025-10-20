import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Grid,
  InputAdornment,
  Chip,
  Card,
  CardContent,
  Tabs,
  Tab
} from '@mui/material';
import {
  Add,
  Search,
  TrendingUp,
  TrendingDown,
  Warning,
  Inventory
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import { stockService } from '../services/stockService';
import { productService } from '../services/productService';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`stock-tabpanel-${index}`}
      aria-labelledby={`stock-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

function Stock() {
  const [stocks, setStocks] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [formData, setFormData] = useState({
    productId: '',
    type: 'in',
    quantity: '',
    reason: '',
    reference: '',
    notes: ''
  });

  useEffect(() => {
    fetchStocks();
    fetchProducts();
  }, []);

  const fetchStocks = async () => {
    try {
      setLoading(true);
      const response = await stockService.getStock({
        search: searchTerm,
        lowStock: lowStockFilter
      });
      setStocks(response.stocks || []);
    } catch (err) {
      setError('Failed to fetch stock data');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productService.getProducts();
      setProducts(response.products || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchStocks();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, lowStockFilter]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleOpenDialog = (product = null) => {
    if (product) {
      setSelectedProduct(product);
      setFormData({
        productId: product._id,
        type: 'in',
        quantity: '',
        reason: '',
        reference: '',
        notes: ''
      });
    } else {
      setSelectedProduct(null);
      setFormData({
        productId: '',
        type: 'in',
        quantity: '',
        reason: '',
        reference: '',
        notes: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedProduct(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await stockService.adjustStock(formData);
      handleCloseDialog();
      fetchStocks();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to adjust stock');
    }
  };

  const getStockStatus = (currentStock, minStockLevel) => {
    if (currentStock === 0) return { status: 'Out of Stock', color: 'error' };
    if (currentStock <= minStockLevel) return { status: 'Low Stock', color: 'warning' };
    return { status: 'In Stock', color: 'success' };
  };

  const columns = [
    { field: 'product.name', headerName: 'Product', width: 200 },
    { field: 'product.sku', headerName: 'SKU', width: 120 },
    { field: 'product.category', headerName: 'Category', width: 120 },
    { 
      field: 'currentStock', 
      headerName: 'Current Stock', 
      width: 120,
      renderCell: (params) => (
        <Box display="flex" alignItems="center">
          <Typography variant="body2" sx={{ mr: 1 }}>
            {params.value}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {params.row.product?.unit}
          </Typography>
        </Box>
      )
    },
    { 
      field: 'availableStock', 
      headerName: 'Available', 
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value}
        </Typography>
      )
    },
    { 
      field: 'reservedStock', 
      headerName: 'Reserved', 
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value}
        </Typography>
      )
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => {
        const status = getStockStatus(params.row.currentStock, params.row.product?.minStockLevel);
        return (
          <Chip
            label={status.status}
            color={status.color}
            size="small"
          />
        );
      }
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      renderCell: (params) => (
        <Button
          size="small"
          variant="outlined"
          onClick={() => handleOpenDialog(params.row)}
        >
          Adjust
        </Button>
      )
    }
  ];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Stock Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
        >
          Adjust Stock
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>Filter</InputLabel>
              <Select
                value={lowStockFilter}
                onChange={(e) => setLowStockFilter(e.target.value)}
                label="Filter"
              >
                <MenuItem value={false}>All Items</MenuItem>
                <MenuItem value={true}>Low Stock Only</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ height: 400, width: '100%' }}>
        <DataGrid
          rows={stocks}
          columns={columns}
          pageSize={10}
          rowsPerPageOptions={[10, 25, 50]}
          disableSelectionOnClick
          getRowId={(row) => row._id}
        />
      </Paper>

      {/* Stock Adjustment Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {selectedProduct ? `Adjust Stock - ${selectedProduct.product?.name}` : 'Adjust Stock'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {!selectedProduct && (
                <Grid item xs={12}>
                  <FormControl fullWidth required>
                    <InputLabel>Product</InputLabel>
                    <Select
                      value={formData.productId}
                      onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                      label="Product"
                    >
                      {products.map((product) => (
                        <MenuItem key={product._id} value={product._id}>
                          {product.name} ({product.sku})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              )}
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Transaction Type</InputLabel>
                  <Select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    label="Transaction Type"
                  >
                    <MenuItem value="in">
                      <Box display="flex" alignItems="center">
                        <TrendingUp color="success" sx={{ mr: 1 }} />
                        Stock In
                      </Box>
                    </MenuItem>
                    <MenuItem value="out">
                      <Box display="flex" alignItems="center">
                        <TrendingDown color="error" sx={{ mr: 1 }} />
                        Stock Out
                      </Box>
                    </MenuItem>
                    <MenuItem value="adjustment">
                      <Box display="flex" alignItems="center">
                        <Inventory sx={{ mr: 1 }} />
                        Adjustment
                      </Box>
                    </MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Quantity"
                  name="quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Reason"
                  name="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  required
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Reference"
                  name="reference"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  name="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              Adjust Stock
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

export default Stock;
