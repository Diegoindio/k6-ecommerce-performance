# Resultado por endpoint x SLO

SLO: latência média <= 400 ms e erros da aplicação (5xx) <= 1%
Execução: 2026-12-13T21:12:41 (início) | BASE_URL: http://localhost:3000 | cenário: all

| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros app | Situação |
|---|---:|---:|---:|---:|---:|---|
| GET /status | 1 | 5.0 | 5.0 | 5.0 | 0.00% | ✅ OK |
| POST /auth/register | 171 | 20.0 | 33.5 | 66.2 | 0.00% | ✅ OK |
| POST /auth/login | 252 | 13.6 | 28.8 | 54.3 | 0.00% | ✅ OK |
| GET /auth/me | 171 | 1.8 | 16.5 | 33.2 | 0.00% | ✅ OK |
| GET /categories | 1 | 0.6 | 0.6 | 0.6 | 0.00% | ✅ OK |
| GET /products | 1683 | 1098.5 | 2501.2 | 2504.1 | 0.00% | ❌ latência |
| GET /products/:id | 1716 | 0.6 | 0.9 | 17.1 | 0.00% | ✅ OK |
| GET /products/:id/stock | 1683 | 0.4 | 0.7 | 18.1 | 0.00% | ✅ OK |
| POST /products | 33 | 1.4 | 1.9 | 7.3 | 0.00% | ✅ OK |
| GET /search/products | 1683 | 1359.6 | 2002.2 | 2008.5 | 0.00% | ❌ latência |
| GET /cart | 746 | 0.6 | 0.9 | 19.4 | 0.00% | ✅ OK |
| POST /cart/items | 746 | 0.8 | 1.2 | 18.9 | 0.00% | ✅ OK |
| POST /orders | 746 | 51.6 | 52.4 | 76.7 | 89.41% | ❌ erros |
| GET /orders | 746 | 51.1 | 51.9 | 67.7 | 30.56% | ❌ erros |
| GET /orders/:id | 79 | 0.7 | 1.1 | 2.4 | 0.00% | ✅ OK |

Total de requests: 11203
