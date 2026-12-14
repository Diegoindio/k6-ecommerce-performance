import http from 'k6/http';
import { ENV } from '../config/env.js';
import { appErrors } from '../metrics/customMetrics.js';

// Cliente HTTP único usado por todos os módulos de API.
// - monta URL a partir da variável de ambiente BASE_URL
// - injeta o token Bearer quando informado (token gerado em outra request)
// - aplica as tags "endpoint" e "name" (agrupa /products/123 e /products/456)
// - alimenta a métrica customizada app_errors
export function request(method, path, { body, token, endpoint, expected } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = {
    headers,
    tags: { endpoint, name: endpoint },
  };
  // Alguns 4xx são respostas esperadas de negócio (ex.: 409 estoque). Quando
  // informado, só esses status contam como "sucesso" em http_req_failed.
  if (expected) params.responseCallback = http.expectedStatuses(...expected);

  const url = `${ENV.BASE_URL}${path}`;
  const payload = body === undefined ? null : JSON.stringify(body);
  const res = http.request(method, url, payload, params);

  // Erro da aplicação = 5xx ou sem resposta (status 0). 4xx não entra aqui.
  appErrors.add(res.status === 0 || res.status >= 500, { endpoint });
  return res;
}

export function safeJson(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}
