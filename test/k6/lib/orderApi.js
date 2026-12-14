import { check } from 'k6';
import { EP } from '../config/endpoints.js';
import { request, safeJson } from './httpClient.js';
import { ordersCreated } from '../metrics/customMetrics.js';

export function clearCart(token) {
  // DELETE /cart não está no SLO; serve só para garantir carrinho limpo
  request('DELETE', '/cart', { token, endpoint: 'DELETE /cart' });
}

export function addToCart(token, productId, quantity = 1) {
  const res = request('POST', '/cart/items', {
    token,
    body: { productId, quantity },
    endpoint: EP.CART_ADD,
  });
  check(res, { 'cart add: status 201': (r) => r.status === 201 });
  return res.status === 201;
}

export function getCart(token) {
  const res = request('GET', '/cart', { token, endpoint: EP.CART_GET });
  check(res, {
    'cart: status 200': (r) => r.status === 200,
    'cart: contém itens': (r) => (safeJson(r)?.items || []).length > 0,
  });
}

export function createOrder(token) {
  const res = request('POST', '/orders', { token, endpoint: EP.ORDER_CREATE });
  const body = safeJson(res);
  const ok = check(res, {
    'order: status 201': (r) => r.status === 201,
    'order: status PENDING': () => body?.status === 'PENDING',
  });
  if (ok) ordersCreated.add(1);
  return ok ? body : null;
}

export function listOrders(token) {
  const res = request('GET', '/orders', { token, endpoint: EP.ORDERS_LIST });
  check(res, { 'orders: status 200': (r) => r.status === 200 });
}

export function getOrder(token, id) {
  const res = request('GET', `/orders/${id}`, { token, endpoint: EP.ORDER_GET });
  check(res, {
    'order get: status 200': (r) => r.status === 200,
    'order get: id confere': (r) => safeJson(r)?.id === id,
  });
}
