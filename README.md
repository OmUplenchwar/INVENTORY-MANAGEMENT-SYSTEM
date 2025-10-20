# Inventory Management System

A comprehensive inventory management system built with React.js, Node.js, Express, and MongoDB. This system allows you to manage products, track stock levels, and handle supplier relationships with a modern, responsive interface.

## Features

### 🏪 Product Management
- Add, edit, and delete products
- SKU management and categorization
- Price and cost tracking
- Product images and descriptions
- Supplier association

### 📦 Stock Management
- Real-time stock level tracking
- Stock in/out transactions
- Low stock alerts and notifications
- Stock adjustment capabilities
- Transaction history and audit trail

### 🏢 Supplier Management
- Complete supplier information management
- Contact details and address tracking
- Payment terms and rating system
- Supplier performance analytics

### 📊 Dashboard & Analytics
- Real-time dashboard with key metrics
- Stock value calculations
- Low stock alerts
- Sales performance charts
- Category-wise analytics

### 🔐 Authentication & Security
- User registration and login
- Role-based access control (Admin, Manager, Employee)
- JWT token authentication
- Secure API endpoints

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **express-validator** - Input validation

### Frontend
- **React.js** - UI framework
- **Material-UI (MUI)** - Component library
- **React Router** - Navigation
- **Axios** - HTTP client
- **Recharts** - Data visualization
- **MUI X Data Grid** - Advanced data tables

## Project Structure

```
inventory-management/
├── backend/
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware
│   ├── config.env        # Environment variables
│   └── server.js         # Main server file
├── frontend/
│   ├── public/           # Static files
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts
│   │   ├── services/     # API services
│   │   └── utils/        # Utility functions
│   └── package.json
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/inventory_management
JWT_SECRET=your_jwt_secret_key_here
NODE_ENV=development
```

4. Start the backend server:
```bash
npm start
```

The backend will be running on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The frontend will be running on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `GET /api/suppliers/:id` - Get single supplier
- `POST /api/suppliers` - Create supplier
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Delete supplier

### Stock Management
- `GET /api/stock` - Get stock levels
- `GET /api/stock/product/:id` - Get product stock
- `POST /api/stock/adjust` - Adjust stock
- `GET /api/stock/transactions/:id` - Get stock transactions
- `GET /api/stock/alerts/low-stock` - Get low stock alerts

## Usage

### Getting Started

1. **Register/Login**: Create an account or login with existing credentials
2. **Add Suppliers**: Start by adding your suppliers with complete contact information
3. **Add Products**: Create products and associate them with suppliers
4. **Manage Stock**: Track stock levels and perform stock adjustments
5. **Monitor Dashboard**: Keep an eye on key metrics and low stock alerts

### Key Features

#### Product Management
- Create products with detailed information
- Set minimum and maximum stock levels
- Associate products with suppliers
- Track pricing and cost information

#### Stock Tracking
- Real-time stock level monitoring
- Stock in/out transactions with reasons
- Automatic low stock alerts
- Stock adjustment capabilities

#### Supplier Management
- Complete supplier profiles
- Contact information and addresses
- Payment terms and ratings
- Performance tracking

#### Dashboard Analytics
- Total products and stock value
- Low stock item alerts
- Sales performance charts
- Category-wise analytics

## User Roles

- **Admin**: Full access to all features
- **Manager**: Can manage products, suppliers, and stock
- **Employee**: Can view and adjust stock levels

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation and sanitization
- Role-based access control
- Secure API endpoints

## Development

### Adding New Features

1. **Backend**: Add new routes in the `routes/` directory
2. **Frontend**: Create new components in the `components/` directory
3. **API Integration**: Add new services in the `services/` directory

### Database Schema

The system uses the following main collections:
- **Users**: User accounts and authentication
- **Products**: Product information and details
- **Suppliers**: Supplier information and contacts
- **Stock**: Current stock levels and tracking
- **StockTransactions**: Audit trail of all stock movements

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.

---

**Note**: Make sure to update the JWT secret and MongoDB connection string in production environments for security purposes.
