import { group } from 'k6';
import { customerForVU, searchTerms } from '../data/testData.js';
import { newProduct, newUser, pick, randomInt } from '../helpers/dataFactory.js';
import { thinkTime } from '../helpers/thinkTime.js';
import { checkoutDuration } from '../metrics/customMetrics.js';
import { login, me, register } from '../lib/authApi.js';
import { createProduct, getProduct, getStock, listProducts, searchProducts } from '../lib/catalogApi.js';
import { addToCart, clearCart, createOrder, getCart, getOrder, listOrders } from '../lib/orderApi.js';

// Token do cliente do VU. Variável de módulo = uma por VU, então o login
// é feito uma vez e o token é reaproveitado nas iterações seguintes.
let customerToken = null;

function getCustomerToken() {
  if (!customerToken) {
    const customer = customerForVU();          // massa vinda do SharedArray
    customerToken = login(customer.email, customer.password);
  }
  return customerToken;
}

function browseCatalog() {
  let product;
  group('01 - catálogo', () => {
    const products = listProducts(randomInt(1, 50), 20);
    thinkTime();

    const term = pick(searchTerms);              // massa vinda do SharedArray
    searchProducts(term);
    thinkTime();

    const chosen = products.length ? pick(products) : { id: randomInt(1, 5000) };
    product = getProduct(chosen.id);
    getStock(chosen.id);
  });
  return product;
}

function checkout(productId) {
  group('03 - checkout', () => {
    const token = getCustomerToken();
    if (!token) return;

    const start = Date.now();
    clearCart(token);
    if (!addToCart(token, productId, 1)) return;
    getCart(token);
    thinkTime();

    const order = createOrder(token);
    checkoutDuration.add(Date.now() - start);

    listOrders(token);
    // Reaproveita o id do pedido retornado pela request anterior
    if (order) getOrder(token, order.id);
  });
}

// ---------------------------------------------------------------------------
// Jornada completa (modelo FECHADO)
// ---------------------------------------------------------------------------
export function jornadaDeCompra(data) {
  const product = browseCatalog();
  thinkTime();

  group('02 - cadastro de novo cliente', () => {
    const user = newUser();                      // dados únicos gerados na hora
    if (register(user)) {
      const token = login(user.email, user.password);
      if (token) me(token);                      // token reaproveitado
    }
  });
  thinkTime();

  checkout(product?.id || randomInt(1, 5000));
  thinkTime();

  // 20% das iterações: administrador cadastra um produto novo.
  // Usa o token gerado na função setup() e as categorias que ela buscou.
  if (Math.random() < 0.2) {
    group('04 - admin cadastra produto', () => {
      const created = createProduct(data.adminToken, newProduct(pick(data.categoryIds)));
      if (created) getProduct(created.id);       // id reaproveitado da resposta
    });
  }
}

// ---------------------------------------------------------------------------
// Navegação + checkout (modelo ABERTO)
// ---------------------------------------------------------------------------
export function navegacaoECheckout() {
  const product = browseCatalog();
  if (Math.random() < 0.35) {
    checkout(product?.id || randomInt(1, 5000));
  }
}
