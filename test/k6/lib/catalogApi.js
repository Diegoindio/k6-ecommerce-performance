import { check } from 'k6';
import { EP } from '../config/endpoints.js';
import { request, safeJson } from './httpClient.js';
import { productsCreated } from '../metrics/customMetrics.js';

export function listCategories() {
  const res = request('GET', '/categories', { endpoint: EP.CATEGORIES });
  check(res, { 'categories: status 200': (r) => r.status === 200 });
  return safeJson(res)?.items || [];
}

export function listProducts(page = 1, limit = 20) {
  const res = request('GET', `/products?page=${page}&limit=${limit}`, { endpoint: EP.PRODUCTS_LIST });
  const body = safeJson(res);
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: lista paginada não vazia': () => Array.isArray(body?.items) && body.items.length > 0,
  });
  return body?.items || [];
}

export function searchProducts(term) {
  const q = encodeURIComponent(term.q);
  const res = request('GET', `/search/products?q=${q}&page=1&limit=10`, { endpoint: EP.SEARCH });
  check(res, {
    'search: status 200': (r) => r.status === 200,
    'search: possui campo total': (r) => typeof safeJson(r)?.total === 'number',
  });
  return safeJson(res)?.items || [];
}

export function getProduct(id) {
  const res = request('GET', `/products/${id}`, { endpoint: EP.PRODUCT_GET });
  check(res, {
    'product: status 200': (r) => r.status === 200,
    'product: id confere': (r) => safeJson(r)?.id === id,
  });
  return safeJson(res);
}

export function getStock(id) {
  const res = request('GET', `/products/${id}/stock`, { endpoint: EP.PRODUCT_STOCK });
  check(res, { 'stock: status 200': (r) => r.status === 200 });
  return safeJson(res)?.stock;
}

export function createProduct(token, product) {
  const res = request('POST', '/products', { token, body: product, endpoint: EP.PRODUCT_CREATE });
  const body = safeJson(res);
  const ok = check(res, {
    'create product: status 201': (r) => r.status === 201,
    'create product: nome único gravado': () => body?.name === product.name,
  });
  if (ok) productsCreated.add(1);
  return ok ? body : null;
}
