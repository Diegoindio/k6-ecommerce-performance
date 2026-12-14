import { SharedArray } from 'k6/data';

// Data Driven Test com SharedArray.
// O arquivo é lido UMA vez (no init) e a memória é compartilhada entre
// todos os VUs, em vez de cada VU carregar a sua própria cópia.

// Clientes pré-cadastrados na API (seed), usados para login
export const customers = new SharedArray('clientes', function () {
  return JSON.parse(open('./users.json'));
});

// Termos de busca + categoria usados em GET /search/products
export const searchTerms = new SharedArray('termos-de-busca', function () {
  return JSON.parse(open('./search-terms.json'));
});

// Cada VU usa sempre o mesmo cliente, para dois VUs não mexerem no
// mesmo carrinho ao mesmo tempo (o que geraria erro causado pelo teste).
export function customerForVU() {
  return customers[(__VU - 1) % customers.length];
}
