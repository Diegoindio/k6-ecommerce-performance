// Nome lógico de cada endpoint. É usado como tag "endpoint" em todas as
// requests, o que permite criar thresholds e relatórios por endpoint
// (e não só para o teste inteiro).
export const EP = {
  STATUS: 'GET /status',
  REGISTER: 'POST /auth/register',
  LOGIN: 'POST /auth/login',
  ME: 'GET /auth/me',
  CATEGORIES: 'GET /categories',
  PRODUCTS_LIST: 'GET /products',
  PRODUCT_GET: 'GET /products/:id',
  PRODUCT_STOCK: 'GET /products/:id/stock',
  PRODUCT_CREATE: 'POST /products',
  SEARCH: 'GET /search/products',
  CART_GET: 'GET /cart',
  CART_ADD: 'POST /cart/items',
  ORDER_CREATE: 'POST /orders',
  ORDERS_LIST: 'GET /orders',
  ORDER_GET: 'GET /orders/:id',
};

export const ALL_ENDPOINTS = Object.values(EP);
