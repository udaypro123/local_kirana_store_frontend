import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ImageOff, Package, ZoomIn, ZoomOut } from 'lucide-react';
import api from '@/shared/api/axios';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import getMediaUrl from '@/shared/utils/mediaUrl';
import { formatQuantity } from '@/shared/utils/unitUtils';

function Detail({ label, children }) {
  if (children === undefined || children === null || children === '') return null;
  return (
    <div className="min-w-0 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/70">
      <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function ProductDetails() {
  const { productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, language } = useLanguage();
  const initialProduct = location.state?.product?._id === productId
    ? location.state.product
    : null;
  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);
  const source = searchParams.get('source');

  useEffect(() => {
    if (location.state?.product?._id === productId) {
      setProduct(location.state.product);
      setLoading(false);
      return;
    }

    let active = true;
    const fetchProduct = async () => {
      setLoading(true);
      setError('');
      try {
        let response;
        if (source === 'shop') {
          const shopId = searchParams.get('shopId');
          if (!shopId) throw new Error(translateText("Product details could not be loaded."));
          response = await api.get(`/appointments/shop/${shopId}/products`);
          const found = response.data.data?.find((item) => item._id === productId);
          if (!found) throw new Error(translateText("Product details could not be loaded."));
          response = { data: { data: found } };
        } else if (source === 'market') {
          const suppliers = searchParams.get('suppliers');
          if (!suppliers) throw new Error(translateText("Product details could not be loaded."));
          response = await api.get('/market/products', { params: { suppliers, limit: 200 } });
          const found = response.data.data?.find((item) => item._id === productId);
          if (!found) throw new Error(translateText("Product details could not be loaded."));
          response = { data: { data: found } };
        } else {
          response = await api.get(`/products/${productId}`);
        }
        if (active) setProduct(response.data.data);
      } catch (fetchError) {
        if (active) {
          setProduct(null);
          setError(fetchError.response?.data?.message || fetchError.message || translateText("Product details could not be loaded."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProduct();
    return () => {
      active = false;
    };
  }, [productId, source, searchParams, location.state]);

  const goBack = () => {
    if (location.state?.from) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const categoryName = typeof product?.category === 'object'
    ? (language === 'hi' && product.category?.nameHi ? product.category.nameHi : product.category?.name)
    : product?.category;
  const name = language === 'hi' && product?.nameHi ? product.nameHi : product?.name;
  const images = Array.isArray(product?.images) ? product.images : [];
  const selectedImage = images[selectedImageIndex] || images[0];

  useEffect(() => {
    setSelectedImageIndex(0);
    setImageZoom(1);
  }, [productId]);

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-3 sm:p-5">
      <button type="button" onClick={goBack} className="btn-secondary inline-flex items-center gap-2">
        <ArrowLeft className="h-4 w-4" />
        {translateText("Back")}
      </button>

      {loading ? (
        <div className="card min-h-64"><LoadingIndicator variant="page" size="large" className="h-full min-h-64" /></div>
      ) : error || !product ? (
        <div className="card py-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <p className="text-gray-600 dark:text-gray-300">{error || translateText("Product details could not be loaded.")}</p>
        </div>
      ) : (
        <article className="card overflow-hidden p-0">
          <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-2">
            <div className="space-y-3">
              {images.length > 0 ? (
                <>
                  <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800 sm:h-80">
                    <img
                      src={getMediaUrl(selectedImage)}
                      alt={`${name} ${selectedImageIndex + 1}`}
                      className="h-full w-full object-contain transition-transform duration-200"
                      style={{ transform: `scale(${imageZoom})` }}
                    />
                    <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg bg-white/90 p-1 shadow dark:bg-gray-900/90">
                      <button
                        type="button"
                        onClick={() => setImageZoom((zoom) => Math.max(1, zoom - 0.25))}
                        disabled={imageZoom <= 1}
                        aria-label={t('zoom_out')}
                        title={t('zoom_out')}
                        className="rounded p-2 text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-700"
                      >
                        <ZoomOut className="h-5 w-5" />
                      </button>
                      <span className="min-w-12 text-center text-xs font-medium text-gray-700 dark:text-gray-200">
                        {Math.round(imageZoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setImageZoom((zoom) => Math.min(3, zoom + 0.25))}
                        disabled={imageZoom >= 3}
                        aria-label={t('zoom_in')}
                        title={t('zoom_in')}
                        className="rounded p-2 text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-200 dark:hover:bg-gray-700"
                      >
                        <ZoomIn className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  {images.length > 1 && (
                    <div className="grid grid-cols-3 gap-2">
                      {images.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          type="button"
                          onClick={() => {
                            setSelectedImageIndex(index);
                            setImageZoom(1);
                          }}
                          aria-label={`${name} ${index + 1}`}
                          aria-pressed={selectedImageIndex === index}
                          className={`overflow-hidden rounded-lg border-2 ${selectedImageIndex === index ? 'border-primary-500' : 'border-transparent'}`}
                        >
                          <img
                            src={getMediaUrl(image)}
                            alt=""
                            className="h-20 w-full bg-gray-100 object-contain dark:bg-gray-800"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 sm:h-80">
                  <ImageOff className="h-12 w-12 text-gray-400" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-sm text-gray-500 dark:text-gray-400">{categoryName || translateText("Product")}</p>
              <h1 className="mt-1 text-2xl font-bold text-[color:var(--brand-ember)] dark:text-white">{name}</h1>
              {product.nameHi && product.name && product.nameHi !== product.name && (
                <p className="mt-1 text-sm text-gray-500">{product.nameHi}</p>
              )}
              <p className="mt-4 text-2xl font-bold text-green-600">
                {translateText("Rs")} {product.sellingPrice}
                {product.unit && <span className="ml-1 text-sm font-normal text-gray-500">/ {translateText(product.unit)}</span>}
              </p>
              {product.mrp > product.sellingPrice && (
                <p className="mt-1 text-sm text-gray-500">
                  <span className="line-through">{translateText("Rs")} {product.mrp}</span>
                  {product.discount > 0 && <span className="ml-2 text-orange-500">{product.discount}% {t('discount')}</span>}
                </p>
              )}
              {product.description && (
                <div className="mt-5">
                  <h2 className="font-semibold">{translateText("Description")}</h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{product.description}</p>
                </div>
              )}
            </div>
          </div>

          <section className="border-t border-gray-100 p-4 dark:border-gray-700 sm:p-6">
            <h2 className="mb-3 text-lg font-semibold">{translateText("Product details")}</h2>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Detail label={t('category')}>{categoryName}</Detail>
              <Detail label={t('stock')}>{product.stock !== undefined && `${formatQuantity(product.stock, product.unit)} ${translateText(product.unit)}`}</Detail>
              <Detail label={t('mrp')}>{product.mrp !== undefined ? `${translateText("Rs")} ${product.mrp}` : undefined}</Detail>
              <Detail label={t('discount')}>{product.discount !== undefined ? `${product.discount}%` : undefined}</Detail>
              {product.subProductNames?.length > 0 && (
                <Detail label={translateText("Also known as")}>{product.subProductNames.join(', ')}</Detail>
              )}
              <Detail label={t('expiry_date')}>{product.expiryDate ? new Date(product.expiryDate).toLocaleDateString() : undefined}</Detail>
              <Detail label={t('tax')}>{product.tax !== undefined ? `${product.tax}%` : undefined}</Detail>
              <Detail label={t('min_stock')}>{product.minStockAlert !== undefined && `${formatQuantity(product.minStockAlert, product.unit)} ${translateText(product.unit)}`}</Detail>
              <Detail label={t('barcode')}>{product.barcode}</Detail>
              <Detail label="SKU">{product.sku}</Detail>
              <Detail label={t('supplier')}>{product.supplier?.name}</Detail>
              <Detail label={translateText("Subcategory")}>{product.subcategory?.name}</Detail>
            </dl>
          </section>
        </article>
      )}
    </main>
  );
}
