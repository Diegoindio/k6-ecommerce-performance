# Resultado por endpoint x SLO

SLO: latência média <= 400 ms e erros da aplicação (5xx) <= 1%
Execução: 2026-12-14T00:20:37.545Z | BASE_URL: http://localhost:3000 | cenário: closed

| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros app | Situação |
|---|---:|---:|---:|---:|---:|---|
| GET /status | 1 | 0.6 | 0.6 | 0.6 | 0.00% | ✅ OK |
| POST /auth/register | 1 | 18.3 | 18.3 | 18.3 | 0.00% | ✅ OK |
| POST /auth/login | 3 | 7.3 | 16.3 | 17.9 | 0.00% | ✅ OK |
| GET /auth/me | 1 | 0.6 | 0.6 | 0.6 | 0.00% | ✅ OK |
| GET /categories | 1 | 0.3 | 0.3 | 0.3 | 0.00% | ✅ OK |
| GET /products | 1 | 51.0 | 51.0 | 51.0 | 0.00% | ✅ OK |
| GET /products/:id | 1 | 1.0 | 1.0 | 1.0 | 0.00% | ✅ OK |
| GET /products/:id/stock | 1 | 0.4 | 0.4 | 0.4 | 0.00% | ✅ OK |
| GET /search/products | 1 | 52.2 | 52.2 | 52.2 | 0.00% | ✅ OK |
| GET /cart | 1 | 0.3 | 0.3 | 0.3 | 0.00% | ✅ OK |
| POST /cart/items | 1 | 0.5 | 0.5 | 0.5 | 0.00% | ✅ OK |
| POST /orders | 1 | 51.8 | 51.8 | 51.8 | 0.00% | ✅ OK |
| GET /orders | 1 | 51.3 | 51.3 | 51.3 | 0.00% | ✅ OK |
| GET /orders/:id | 1 | 0.7 | 0.7 | 0.7 | 0.00% | ✅ OK |

Total de requests: 17
