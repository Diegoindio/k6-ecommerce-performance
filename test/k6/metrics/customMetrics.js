import { Counter, Rate, Trend } from 'k6/metrics';

// Métricas customizadas (além das métricas nativas http_req_*)

// Rate: % de respostas que são ERRO DA APLICAÇÃO (5xx ou falha de conexão).
// Diferente de http_req_failed, NÃO conta 4xx causados pelo próprio teste
// (ex.: dado inválido). É a métrica usada para comparar com o SLO de 1%.
export const appErrors = new Rate('app_errors');

// Trend: tempo da jornada de checkout (adicionar ao carrinho -> pedido criado)
export const checkoutDuration = new Trend('checkout_duration', true);

// Trend: tempo do login (para acompanhar o custo do bcrypt no servidor)
export const loginDuration = new Trend('login_duration', true);

// Counters de negócio
export const usersRegistered = new Counter('users_registered');
export const ordersCreated = new Counter('orders_created');
export const productsCreated = new Counter('products_created');
