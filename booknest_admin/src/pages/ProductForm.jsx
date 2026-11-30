import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosClient';
import { getErrorMessage } from '../utils/format';
import { validateProduct } from '../utils/validateProduct';

const EMPTY_FORM = { name: '', sku: '', category: '', price: '', stock: '', status: 'active' };

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    let ignore = false;
    api
      .get('/categories')
      .then((res) => {
        if (!ignore) setCategories(res.data);
      })
      .catch((err) => {
        if (!ignore) setFormError(`Không tải được danh mục: ${getErrorMessage(err)}`);
      });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!isEdit) return undefined;
    let ignore = false;
    setLoadingProduct(true);
    api
      .get(`/products/${id}`)
      .then((res) => {
        if (ignore) return;
        const p = res.data;
        setValues({
          name: p.name,
          sku: p.sku,
          category: p.category,
          price: String(p.price),
          stock: String(p.stock),
          status: p.status,
        });
      })
      .catch((err) => {
        if (ignore) return;
        if (err.response?.status === 404) setNotFound(true);
        else setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoadingProduct(false);
      });
    return () => {
      ignore = true;
    };
  }, [id, isEdit]);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;

    const clientErrors = validateProduct(values);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    const payload = {
      name: values.name.trim(),
      sku: values.sku,
      category: values.category,
      price: Number(values.price),
      stock: Number(values.stock),
      status: values.status,
    };

    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      navigate('/products');
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if (status === 404) {
        setNotFound(true);
      } else if (data?.field) {
        setErrors({ [data.field]: data.message });
      } else {
        setFormError(getErrorMessage(err));
      }
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const title = isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm';

  if (notFound) {
    return (
      <main className="main-content">
        <h1>{title}</h1>
        <p className="state state-error" data-testid="not-found">
          Không tìm thấy sản phẩm
        </p>
        <Link to="/products">Quay lại danh sách</Link>
      </main>
    );
  }

  if (loadingProduct) {
    return (
      <main className="main-content">
        <h1>{title}</h1>
        <p className="state" data-testid="loading">
          Đang tải...
        </p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="main-content">
        <h1>{title}</h1>
        <p className="state state-error" data-testid="error-message">
          {loadError}
        </p>
        <Link to="/products">Quay lại danh sách</Link>
      </main>
    );
  }

  const fieldError = (name) =>
    errors[name] && (
      <p className="field-error" data-testid={`field-error-${name}`}>
        {errors[name]}
      </p>
    );

  return (
    <main className="main-content">
      <h1>{title}</h1>
      <form className="product-form" data-testid="product-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="name">Tên sản phẩm</label>
          <input id="name" name="name" type="text" value={values.name} onChange={handleChange} />
          {fieldError('name')}
        </div>

        <div className="form-field">
          <label htmlFor="sku">SKU</label>
          <input id="sku" name="sku" type="text" placeholder="AB-12345" value={values.sku} onChange={handleChange} />
          {fieldError('sku')}
        </div>

        <div className="form-field">
          <label htmlFor="category">Danh mục</label>
          <select id="category" name="category" value={values.category} onChange={handleChange}>
            <option value="">Chọn danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {fieldError('category')}
        </div>

        <div className="form-field">
          <label htmlFor="price">Giá (₫)</label>
          <input id="price" name="price" type="number" min="0" value={values.price} onChange={handleChange} />
          {fieldError('price')}
        </div>

        <div className="form-field">
          <label htmlFor="stock">Tồn kho</label>
          <input id="stock" name="stock" type="number" min="0" step="1" value={values.stock} onChange={handleChange} />
          {fieldError('stock')}
        </div>

        <div className="form-field">
          <label htmlFor="status">Trạng thái</label>
          <select id="status" name="status" value={values.status} onChange={handleChange}>
            <option value="active">Đang phát hành</option>
            <option value="inactive">Ngừng phát hành</option>
          </select>
          {fieldError('status')}
        </div>

        {formError && (
          <p className="field-error" data-testid="form-error">
            {formError}
          </p>
        )}

        <div className="form-actions">
          <Link to="/products" className="btn">
            Huỷ
          </Link>
          <button type="submit" className="btn btn-primary" data-testid="submit-button" disabled={submitting}>
            {submitting ? 'Đang lưu' : 'Lưu'}
          </button>
        </div>
      </form>
    </main>
  );
}
