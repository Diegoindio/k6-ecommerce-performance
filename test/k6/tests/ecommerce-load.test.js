// Teste de carga da API de eCommerce (ecommerce_performance_lab_api)
//
// Executar (a partir da raiz do repositório, com a API rodando):
//   k6 run test/k6/tests/ecommerce-load.test.js
//
// Arquivo de entrada: só junta as peças. Toda a lógica fica nos módulos.

import { check, fail } from 'k6';
import { ENV } from '../config/env.js';
import { options as testOptions } from '../config/options.js';
import { EP } from '../config/endpoints.js';
import { request, safeJson } from '../lib/httpClient.js';
import { listCategories } from '../lib/catalogApi.js';
import { buildSummary } from '../helpers/summary.js';
import { jornadaDeCompra, navegacaoECheckout } from '../scenarios/journeys.js';

export const options = testOptions;

// setup(): roda UMA vez antes dos VUs começarem.
// Verifica se a API está no ar, autentica o administrador e busca as
// categorias. O retorno é entregue a todas as iterações (parâmetro "data").
export function setup() {
  const health = request('GET', '/status', { endpoint: EP.STATUS });
  if (health.status !== 200) {
    fail(`API indisponível em ${ENV.BASE_URL} (status ${health.status}). Suba a API antes do teste.`);
  }

  const loginRes = request('POST', '/auth/login', {
    body: { email: ENV.ADMIN_EMAIL, password: ENV.ADMIN_PASSWORD },
    endpoint: EP.LOGIN,
  });
  const adminToken = safeJson(loginRes)?.token;
  check(loginRes, { 'setup: login do admin ok': () => !!adminToken });
  if (!adminToken) fail('Não foi possível autenticar o administrador no setup()');

  const categoryIds = listCategories().map((c) => c.id);
  console.log(`setup(): token do admin gerado, ${categoryIds.length} categorias carregadas`);
  return { adminToken, categoryIds };
}

// Funções executadas pelos cenários (propriedade "exec" em options.js)
export { jornadaDeCompra, navegacaoECheckout };

export function handleSummary(data) {
  return buildSummary(data);
}
