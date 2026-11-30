import { Navigate, Route, Routes } from 'react-router-dom';
import Product from './pages/Product';
import ProductForm from './pages/ProductForm';

function Header() {
  return (
    <header className="header">
      <div className="header-content">BookNest Admin</div>
    </header>
  );
}

export default function App() {
  return (
    <div>
      <Header />
      <Routes>
        <Route path="/" element={<Navigate to="/products" replace />} />
        <Route path="/products" element={<Product />} />
        <Route path="/products/new" element={<ProductForm />} />
        <Route path="/products/:id/edit" element={<ProductForm />} />
      </Routes>
    </div>
  );
}
