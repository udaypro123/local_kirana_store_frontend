import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, X, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useAuth } from '@/shared/contexts/AuthContext';
import api from '@/shared/api/axios';
import getMediaUrl from '@/shared/utils/mediaUrl';
import {
  convertQuantity,
  formatQuantity,
  getQuantityHint,
  getUnitConfig,
  normalizeForInput
} from '@/shared/utils/unitUtils';

export default function Products() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState('all');
  const [uploadingImage, setUploadingImage] = useState(false);

  const emptyForm = {
    name: '',
    nameHi: '',
    subProductNames: '',
    category: '',
    barcode: '',
    sku: '',
    sellingPrice: '',
    mrp: '',
    discount: 0,
    stock: 0,
    minStockAlert: 10,
    unit: 'piece',
    expiryDate: '',
    tax: 0,
    images: []
  };
  const [form, setForm] = useState(emptyForm);

  const isSupplierUser = user?.role === 'staff';
  const canAccessProducts = Boolean(user);
  const quickAddMode = new URLSearchParams(location.search).get('action') === 'add';

  useEffect(() => {
    if (!canAccessProducts) {
      setLoading(false);
      setProducts([]);
      return;
    }
    fetchProducts();
  }, [filter, canAccessProducts]);

  useEffect(() => {
    if (canAccessProducts) fetchCategories();
  }, [canAccessProducts]);

  useEffect(() => {
    if (canAccessProducts && quickAddMode && !showModal) {
      setEditingProduct(null);
      setForm(emptyForm);
      setShowModal(true);
    }
  }, [canAccessProducts, quickAddMode, showModal]);

  const fetchProducts = async () => {
    try {
      const params = { search, limit: 100 };
      if (filter === 'lowStock') params.lowStock = 'true';
      if (filter === 'outOfStock') params.outOfStock = 'true';
      const res = await api.get('/products', { params });
      setProducts(res.data.data || []);
    } catch (err) {
      if (err.response?.status === 403) {
        setProducts([]);
      } else {
        toast.error(err.response?.data?.message || translateText("Failed to load products"), { id: 'products-load-error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.post('/categories/seed-defaults');
      setCategories(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to load product categories"));
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!canAccessProducts) return;
    setLoading(true);
    fetchProducts();
  };

  const openAdd = () => {
    if (quickAddMode) {
      navigate('/products', { replace: true });
    }
    setEditingProduct(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    if (quickAddMode) {
      navigate('/products', { replace: true });
    }
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      nameHi: product.nameHi || '',
      subProductNames: Array.isArray(product.subProductNames) ? product.subProductNames.join(', ') : '',
      category: product.category?._id || product.category || '',
      barcode: product.barcode || '',
      sku: product.sku || '',
      sellingPrice: product.sellingPrice ?? '',
      mrp: product.mrp ?? '',
      discount: product.discount ?? 0,
      stock: product.stock ?? 0,
      minStockAlert: product.minStockAlert ?? 10,
      unit: product.unit || 'piece',
      expiryDate: product.expiryDate ? product.expiryDate.split('T')[0] : '',
      tax: product.tax ?? 0,
      images: Array.isArray(product.images) ? product.images : []
    });
    setShowModal(true);
  };

  const handleUnitChange = (nextUnit) => {
    setForm((prev) => {
      const next = { ...prev, unit: nextUnit };
      const stockValue = prev.stock !== '' ? convertQuantity(prev.stock, prev.unit, nextUnit) : null;
      const minStockValue = prev.minStockAlert !== '' ? convertQuantity(prev.minStockAlert, prev.unit, nextUnit) : null;

      if (stockValue !== null) next.stock = normalizeForInput(stockValue, nextUnit, 0);
      if (minStockValue !== null) next.minStockAlert = normalizeForInput(minStockValue, nextUnit, 0);
      return next;
    });
  };

  const handleImageUpload = async (files) => {
    const selectedFiles = Array.from(files || []);
    if (selectedFiles.length === 0) return;

    if (selectedFiles.length > 3 - form.images.length) {
      toast.error(t('product_image_limit'));
      return;
    }

    const invalidFile = selectedFiles.find((file) => !file.type.startsWith('image/'));
    if (invalidFile) {
      toast.error(translateText("Please select an image file"));
      return;
    }

    const oversizedFile = selectedFiles.find((file) => file.size > 5 * 1024 * 1024);
    if (oversizedFile) {
      toast.error(translateText("Image size must be 5MB or less"));
      return;
    }

    setUploadingImage(true);
    const uploadedUrls = [];
    try {
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', 'product');

        const res = await api.post('/media/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const uploadedUrl = res.data?.data?.url;
        if (!uploadedUrl) {
          throw new Error('Upload response missing file URL');
        }
        uploadedUrls.push(uploadedUrl);
      }

      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      toast.success(t('product_images_uploaded'));
    } catch (err) {
      if (uploadedUrls.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      }
      toast.error(err.response?.data?.message || err.message || translateText("Failed to upload image"));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canAccessProducts) return;
    try {
      const payload = { ...form };
      payload.subProductNames = [...new Set(
        form.subProductNames
          .split(/[,\n]/)
          .map((name) => name.trim())
          .filter(Boolean)
      )];

      ['sellingPrice', 'mrp', 'discount', 'stock', 'minStockAlert', 'tax'].forEach((field) => {
        if (payload[field] !== '') payload[field] = Number(payload[field]);
      });

      if (!payload.category) delete payload.category;
      if (!payload.images || payload.images.length === 0) delete payload.images;

      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
        toast.success(translateText("Product updated"));
      } else {
        await api.post('/products', payload);
        toast.success(translateText("Product added"));
      }
      closeModal();
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to save product"));
    }
  };

  const handleDelete = async (id) => {
    if (!canAccessProducts) return;
    if (!confirm(t('are_you_sure'))) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success(translateText("Product deleted"));
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to delete product"));
    }
  };

  const units = ['piece', 'kg', 'g', 'litre', 'ml', 'pack', 'dozen', 'box', 'meter'];
  const selectedUnitConfig = getUnitConfig(form.unit);
  const quantityHint = getQuantityHint(form.unit);

  if (!canAccessProducts) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Package className="h-6 w-6" /> {t('products')}
        </h1>
        <div className="card">
          <p className="text-sm text-gray-500">{translateText("You do not have products permission for this account.")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Package className="h-6 w-6" /> {t('products')}
        </h1>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> {t('add_product')}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              className="input-field pl-10"
              placeholder={`${t('search')} - name, barcode, SKU...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary">{t('search')}</button>
        </form>
        <select className="input-field w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">{t('total_products')}</option>
          <option value="lowStock">{t('low_stock')}</option>
          <option value="outOfStock">{t('out_of_stock')}</option>
        </select>
      </div>

      <div>
        {loading ? (
          <div className="card"><LoadingIndicator size="small" className="py-6" /></div>
        ) : products.length === 0 ? (
          <div className="card text-center py-8 text-gray-400">{t('no_data')}</div>
        ) : (
          <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {products.map((p) => {
              return (
                <article
                  key={p._id}
                  className="min-w-0 rounded-[17px] border border-[color:var(--panel-border-light)] bg-[color:var(--surface-light)] p-2.5 shadow-[0_14px_30px_-25px_color-mix(in_srgb,var(--brand-teal)_56%,transparent),0_4px_10px_-8px_rgba(0,0,0,0.24)] dark:border-[color:var(--panel-border-dark)] dark:bg-[color:var(--surface-dark)] sm:p-3"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${p._id}?source=business`, {
                      state: { product: p, from: `${location.pathname}${location.search}` }
                    })}
                    className="block w-full bg-transparent p-0 text-left"
                    aria-label={`${translateText("View details")}: ${p.name}`}
                  >
                    {p.images?.[0] ? (
                      <img
                        src={getMediaUrl(p.images[0])}
                        alt={p.name}
                        className="h-24 w-full rounded-lg border border-[color:var(--brand-teal)]/20 object-cover sm:h-28 md:aspect-[4/3] md:h-auto md:object-contain md:bg-gray-50 md:p-2 dark:md:bg-gray-800"
                      />
                    ) : (
                      <div className="flex h-24 w-full items-center justify-center rounded-lg border border-[color:var(--brand-teal)]/20 bg-gray-100 dark:bg-gray-700 sm:h-28 md:aspect-[4/3] md:h-auto">
                        <Package className="h-7 w-7 text-gray-400" />
                      </div>
                    )}
                    <span className="mt-2 block truncate text-sm font-semibold text-[color:var(--brand-ember)] dark:text-white sm:text-base" title={p.name}>{p.name}</span>
                    <span className="mt-1 block text-sm font-semibold text-[color:var(--brand-ember)] dark:text-white">{translateText("Rs")} {p.sellingPrice}</span>
                  </button>

                  <div className="mt-3 flex flex-col gap-2 border-t border-[color:var(--panel-border-light)] pt-2 dark:border-[color:var(--panel-border-dark)]">
                    <div className="flex min-w-0 justify-between gap-1 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="inline-flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs text-blue-600 hover:bg-blue-50 sm:px-2 sm:text-sm dark:hover:bg-blue-900/20"
                        aria-label={`${t('edit')} ${p.name}`}
                      >
                        <Edit2 className="h-4 w-4" />{t('edit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p._id)}
                        className="inline-flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs text-red-600 hover:bg-red-50 sm:px-2 sm:text-sm dark:hover:bg-red-900/20"
                        aria-label={`${t('delete')} ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />{t('delete')}
                      </button>
                    </div>
                  </div>

                </article>
              );
            })}
          </div>

          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-[38.4rem] max-h-[calc(100dvh-1rem)] sm:max-h-[90vh] overflow-y-auto overscroll-contain p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingProduct ? t('edit_product') : t('add_product')}
              </h2>
              <button onClick={closeModal} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="col-span-1 sm:col-span-2">
                  <label className="text-sm font-medium">{t('product_name')} *</label>
                  <input
                    type="text"
                    className="input-field"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="col-span-1 sm:col-span-2">
                  <label className="text-sm font-medium">{t('product_name')}{" "}{translateText("(Hindi)")}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={form.nameHi}
                    onChange={(e) => setForm({ ...form, nameHi: e.target.value })}
                  />
                </div>

                <div className="col-span-1 sm:col-span-2">
                  <label className="text-sm font-medium">{translateText("Sub-product names")}</label>
                  <textarea
                    className="input-field min-h-20 resize-y"
                    value={form.subProductNames}
                    onChange={(e) => setForm({ ...form, subProductNames: e.target.value })}
                    placeholder={translateText("Enter common or alternate product names, separated by commas")}
                    aria-describedby="alternative-names-help"
                  />
                  <p id="alternative-names-help" className="mt-1 text-xs text-gray-500">
                    {translateText("Customers can find this product by searching any of these names.")}
                  </p>
                </div>

                <div className="col-span-1 sm:col-span-2">
                  <label className="text-sm font-medium">{translateText("Product Image")}</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="input-field"
                    onChange={(e) => {
                      handleImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                    disabled={uploadingImage || form.images.length >= 3}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {t('product_images_help')} ({form.images.length}/3)
                  </p>
                  {uploadingImage && <p className="text-xs text-gray-500 mt-1">{translateText("Uploading image...")}</p>}
                  {form.images?.length > 0 && (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {form.images.map((image, index) => (
                        <div key={`${image}-${index}`} className="relative">
                          <img
                            src={getMediaUrl(image)}
                            alt={`${translateText("Product preview")} ${index + 1}`}
                            className="h-24 w-full rounded-lg border border-[color:var(--brand-teal)]/20 bg-gray-50 object-contain p-1 dark:bg-gray-800"
                          />
                          <button
                            type="button"
                            className="btn-secondary mt-1 w-full py-1 px-2 text-xs"
                            disabled={uploadingImage}
                            onClick={() => setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, imageIndex) => imageIndex !== index)
                            }))}
                          >{t('remove_image')} {index + 1}</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium">{t('category')}</label>
                  <select
                    className="input-field"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="">{translateText("Select")}</option>
                    {categories.flatMap((category) => [
                      <option key={category._id} value={category._id}>{category.name}</option>,
                      ...(category.subcategories || []).map((subcategory) => (
                        <option key={subcategory._id} value={subcategory._id}>
                          {category.name} / {subcategory.name}
                        </option>
                      ))
                    ])}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">{t('barcode')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">{t('selling_price')} *</label>
                  <input
                    type="number"
                    className="input-field"
                    required
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">{t('mrp')}</label>
                  <input
                    type="number"
                    className="input-field"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">{t('discount')} %</label>
                  <input
                    type="number"
                    className="input-field"
                    min="0"
                    max="100"
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">{t('stock')} *</label>
                  <input
                    type="number"
                    className="input-field"
                    required
                    min="0"
                    step={selectedUnitConfig.step}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    onBlur={(e) => setForm({ ...form, stock: normalizeForInput(e.target.value, form.unit, 0) })}
                  />
                  {quantityHint && <p className="text-xs text-gray-500 mt-1">{translateText(quantityHint)}</p>}
                </div>

                <div>
                  <label className="text-sm font-medium">{t('min_stock')}</label>
                  <input
                    type="number"
                    className="input-field"
                    min="0"
                    step={selectedUnitConfig.step}
                    value={form.minStockAlert}
                    onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })}
                    onBlur={(e) => setForm({ ...form, minStockAlert: normalizeForInput(e.target.value, form.unit, 0) })}
                  />
                  {form.minStockAlert !== '' && (
                    <p className="text-xs text-gray-500 mt-1">{translateText("Alert at")} {formatQuantity(form.minStockAlert, form.unit)} {translateText(form.unit)}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium">{t('unit')}</label>
                  <select
                    className="input-field"
                    value={form.unit}
                    onChange={(e) => handleUnitChange(e.target.value)}
                  >
                    {units.map((u) => (
                      <option key={u} value={u}>{translateText(u)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">{t('tax')} %</label>
                  <input
                    type="number"
                    className="input-field"
                    min="0"
                    max="100"
                    value={form.tax}
                    onChange={(e) => setForm({ ...form, tax: e.target.value })}
                  />
                </div>

                {!isSupplierUser && (
                  <div>
                    <label className="text-sm font-medium">{translateText("SKU")}</label>
                    <input
                      type="text"
                      className="input-field"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    />
                  </div>
                )}

                <div className="col-span-1 sm:col-span-2">
                  <label className="text-sm font-medium">{t('expiry_date')}</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1" disabled={uploadingImage}>
                  {editingProduct ? t('update') : t('add')}
                </button>
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
