# Testes de Performance com k6 – API de eCommerce

Projeto de teste de carga com [k6](https://grafana.com/docs/k6/latest/) sobre a
[ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api).

O teste simula clientes navegando no catálogo, buscando produtos, se cadastrando,
colocando itens no carrinho e fechando pedidos, primeiro com **modelo fechado**
(quantidade de usuários virtuais) e depois com **modelo aberto** (throughput).
Toda request é identificada por endpoint, e cada endpoint é comparado com o SLO:
**latência média ≤ 400 ms** e **erros da aplicação ≤ 1%**.

---

## Sumário

1. [Como executar](#como-executar)
2. [Estrutura do projeto](#estrutura-do-projeto)
3. [Onde cada conceito foi aplicado](#onde-cada-conceito-foi-aplicado)
4. [Variáveis de ambiente](#variáveis-de-ambiente)
5. [Resultados e endpoints fora do SLO (bônus)](#resultados-e-endpoints-fora-do-slo-bônus)

---

## Como executar

### Pré-requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) v1.x (testado com v1.4.2)
- Node.js 18+ (apenas para subir a API)

### 1. Subir a API

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

> Reinicie a API antes de cada execução de carga: ela guarda tudo em memória,
> e uma API “limpa” deixa os resultados comparáveis.

### 2. Rodar o teste (a partir da raiz deste repositório)

```bash
# Execução completa (modelo fechado + modelo aberto, ~4 min) com web dashboard exportado
k6 run --out web-dashboard=export=reports/dashboard.html test/k6/tests/ecommerce-load.test.js
```

Ou pelos atalhos do `package.json` (o npm só é usado para chamar o k6):

| Comando | O que faz |
|---|---|
| `npm test` | Execução completa + `reports/dashboard.html` |
| `npm run test:fechado` | Só o modelo fechado (VUs) |
| `npm run test:aberto` | Só o modelo aberto (throughput) |
| `npm run test:smoke` | Execução curta para validar o script |

Para acompanhar o dashboard ao vivo durante a execução, adicione `K6_WEB_DASHBOARD=true`
e abra `http://localhost:5665`.

### 3. Saídas geradas em `reports/`

| Arquivo | Conteúdo |
|---|---|
| `dashboard.html` | Web dashboard do k6 exportado (entregável 2) |
| `endpoints-slo.md` | Tabela por endpoint: requests, média, p95, máx, % erros e situação no SLO |
| `summary.json` | Resumo completo do k6 em JSON (gerado a cada execução) |
| `run-output.txt` | Saída do terminal da execução de referência |

> **O k6 termina com código de saída 99.** Isso é esperado: os thresholds
> reproduzem o SLO e a API viola o SLO em 4 endpoints (veja a seção de resultados).

---

## Estrutura do projeto

```
.
├── README.md
├── package.json                      # atalhos de execução
├── reports/                          # saídas da execução (dashboard, json, tabela por endpoint)
├── evidencias/                       # gráficos e scripts usados no documento do bônus
└── test/
    └── k6/
        ├── tests/
        │   └── ecommerce-load.test.js   # arquivo de entrada: options, setup, exec, handleSummary
        ├── config/
        │   ├── env.js                   # variáveis de ambiente com valores padrão
        │   ├── endpoints.js             # nome lógico de cada endpoint (tag "endpoint")
        │   └── options.js               # cenários (modelo fechado e aberto) e thresholds
        ├── scenarios/
        │   └── journeys.js              # jornadas de usuário executadas pelos cenários
        ├── lib/
        │   ├── httpClient.js            # cliente HTTP único (BASE_URL, token, tags, app_errors)
        │   ├── authApi.js               # register, login, me
        │   ├── catalogApi.js            # categorias, produtos, busca, estoque
        │   └── orderApi.js              # carrinho e pedidos
        ├── helpers/
        │   ├── dataFactory.js           # geração de dados dinâmicos e únicos
        │   ├── thinkTime.js             # pausa aleatória entre ações (sleep)
        │   └── summary.js               # relatório por endpoint x SLO (handleSummary)
        ├── metrics/
        │   └── customMetrics.js         # métricas customizadas
        └── data/
            ├── users.json               # massa de clientes (Data Driven)
            ├── search-terms.json        # massa de termos de busca (Data Driven)
            └── testData.js              # carga das massas com SharedArray
```

---

## Onde cada conceito foi aplicado

### 1. Ramp-up e ramp-down (`stages`)

**Arquivo:** `test/k6/config/options.js`

Os dois cenários usam `stages` com três etapas: sobe a carga, mantém e desce.

```javascript
// Modelo fechado: sobe de 0 a 15 VUs, mantém, desce a 0
stages: [
  { duration: ENV.CLOSED_RAMP_UP, target: ENV.CLOSED_VUS },   // ramp-up   (30s -> 15 VUs)
  { duration: ENV.CLOSED_STEADY, target: ENV.CLOSED_VUS },    // platô     (1m)
  { duration: ENV.CLOSED_RAMP_DOWN, target: 0 },              // ramp-down (20s -> 0)
],
```

No modelo aberto o `target` de cada stage é uma **taxa de iterações por segundo**
(5 → 40 it/s, mantém 40, volta a 0). O `gracefulRampDown: '10s'` dá tempo para as
iterações em andamento terminarem durante o ramp-down.

### 2. Think time (`sleep`)

**Arquivos:** `test/k6/helpers/thinkTime.js` (definição) e `test/k6/scenarios/journeys.js` (uso)

```javascript
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
```

A pausa é aleatória (0,5 s a 2 s por padrão) para os VUs não ficarem sincronizados.
É chamada entre as ações do usuário: depois de listar produtos, depois de buscar,
antes de fechar o pedido e entre os grupos da jornada.

### 3. Checks

**Arquivos:** `test/k6/lib/authApi.js`, `catalogApi.js`, `orderApi.js` e `tests/ecommerce-load.test.js` (setup)

Cada chamada valida status e conteúdo da resposta. Exemplos:

```javascript
check(res, {
  'login: status 200': (r) => r.status === 200,
  'login: token JWT retornado': () => typeof token === 'string' && token.split('.').length === 3,
});

check(res, {
  'order: status 201': (r) => r.status === 201,
  'order: status PENDING': () => body?.status === 'PENDING',
});
```

O resultado dos checks também é usado no threshold `checks: rate>0.95`.

### 4. Thresholds

**Arquivo:** `test/k6/config/options.js` → função `buildThresholds()`

São de dois tipos:

- **Globais**: `http_req_duration` (`avg<400`, `p(95)<1000`), `http_req_failed` (`rate<0.05`),
  `checks` (`rate>0.95`), `app_errors` (`rate<0.01`) e também sobre métricas customizadas
  (`checkout_duration: p(95)<3000`, `login_duration: avg<300`).
- **Por endpoint**: gerados em loop para cada endpoint usando a tag `endpoint`.
  É isso que faz o k6 apontar exatamente qual endpoint violou o SLO.

```javascript
for (const ep of ALL_ENDPOINTS) {
  t[`http_req_duration{endpoint:${ep}}`] = [`avg<${ENV.SLO_AVG_MS}`];  // SLO de latência
  t[`app_errors{endpoint:${ep}}`] = [`rate<${ENV.SLO_ERROR_RATE}`];     // SLO de erros
  t[`http_reqs{endpoint:${ep}}`] = ['count>=0'];  // só para expor a contagem por endpoint
}
```

### 5. Geração dinâmica de dados únicos para cadastros

**Arquivo:** `test/k6/helpers/dataFactory.js` (uso em `scenarios/journeys.js`)

Dois cadastros usam dados que não podem se repetir:

- **Usuário** (`POST /auth/register`): o e-mail é único.
- **Produto** (`POST /products`): o nome é único.

A unicidade vem da combinação de id do VU, número da iteração, timestamp e um UUID:

```javascript
export function uniqueSuffix() {
  return `${__VU}-${__ITER}-${Date.now()}-${uuid().slice(0, 8)}`;
}
// ex.: ana.silva.7-3-1765674845123-9f2c1a0b@perf.test
```

O check `register: retorna o e-mail cadastrado` confirma que nenhum cadastro foi
recusado por duplicidade (a API devolveria 409). Na execução registrada foram
171 usuários e 33 produtos criados, sem nenhum 409.

### 6. Reaproveitamento de dados de outra request

**Arquivos:** `test/k6/scenarios/journeys.js`, `test/k6/lib/httpClient.js`, `tests/ecommerce-load.test.js`

| Dado | Gerado em | Reaproveitado em |
|---|---|---|
| Token JWT do admin | `POST /auth/login` dentro do `setup()` | `POST /products` em todas as iterações (`data.adminToken`) |
| Token JWT do cliente | `POST /auth/login` (1ª iteração do VU) | `/cart`, `/cart/items`, `/orders`, `/orders/:id` nas iterações seguintes |
| Token do usuário recém-cadastrado | `POST /auth/login` | `GET /auth/me` |
| `id` do produto | resposta de `GET /products` | `GET /products/:id`, `GET /products/:id/stock`, `POST /cart/items` |
| `id` do produto criado | resposta de `POST /products` | `GET /products/:id` |
| `id` do pedido | resposta de `POST /orders` | `GET /orders/:id` |
| `id`s das categorias | `GET /categories` no `setup()` | `categoryId` do `POST /products` |

O token é colocado no header pelo cliente HTTP:

```javascript
if (token) headers.Authorization = `Bearer ${token}`;
```

E o token do cliente fica guardado numa variável de módulo (uma por VU), então o
login acontece uma vez e o token é reutilizado:

```javascript
let customerToken = null;
function getCustomerToken() {
  if (!customerToken) {
    const customer = customerForVU();
    customerToken = login(customer.email, customer.password);
  }
  return customerToken;
}
```

### 7. Variáveis de ambiente

**Arquivo:** `test/k6/config/env.js`

Todos os parâmetros que mudam entre execuções são lidos de `__ENV`, com valor padrão
para o teste rodar sem nenhum parâmetro. São usados por todo o projeto: `BASE_URL` no
cliente HTTP, credenciais no `setup()`, cargas e durações em `options.js`, think time
em `thinkTime.js` e o SLO nos thresholds e no relatório. Lista completa na seção
[Variáveis de ambiente](#variáveis-de-ambiente).

```bash
k6 run -e BASE_URL=http://localhost:3000 -e CLOSED_VUS=30 -e OPEN_PEAK_RATE=60 test/k6/tests/ecommerce-load.test.js
```

### 8. Massa de dados de arquivo externo com SharedArray (Data Driven Test)

**Arquivos:** `test/k6/data/users.json`, `test/k6/data/search-terms.json`, `test/k6/data/testData.js`

```javascript
export const customers = new SharedArray('clientes', function () {
  return JSON.parse(open('./users.json'));
});

export const searchTerms = new SharedArray('termos-de-busca', function () {
  return JSON.parse(open('./search-terms.json'));
});
```

- `users.json`: 99 clientes do seed da API. Cada VU usa sempre o mesmo cliente
  (`customerForVU()`), para dois VUs não mexerem no mesmo carrinho ao mesmo tempo.
- `search-terms.json`: termos usados em `GET /search/products`, sorteados a cada iteração.

O `SharedArray` lê o arquivo uma única vez e compartilha a memória entre todos os VUs.

### 9. Função `setup()`

**Arquivo:** `test/k6/tests/ecommerce-load.test.js`

Roda uma vez antes de qualquer VU e prepara o que é comum a todos:

1. Confere se a API está no ar (`GET /status`) e aborta com mensagem clara se não estiver.
2. Faz login do administrador e obtém o token.
3. Busca as categorias existentes.

O retorno `{ adminToken, categoryIds }` chega a todas as iterações pelo parâmetro
`data` (`jornadaDeCompra(data)`), e é usado para cadastrar produtos.

### 10. Métricas customizadas

**Arquivo:** `test/k6/metrics/customMetrics.js`

| Métrica | Tipo | O que mede | Onde é alimentada |
|---|---|---|---|
| `app_errors` | Rate | % de respostas 5xx ou sem resposta: erro **da aplicação**, sem contar 4xx causados pelo teste | `lib/httpClient.js`, em toda request, com a tag `endpoint` |
| `checkout_duration` | Trend | Tempo do checkout completo (carrinho → pedido criado) | `scenarios/journeys.js` |
| `login_duration` | Trend | Duração do login | `lib/authApi.js` |
| `users_registered` | Counter | Usuários cadastrados com sucesso | `lib/authApi.js` |
| `orders_created` | Counter | Pedidos criados com sucesso | `lib/orderApi.js` |
| `products_created` | Counter | Produtos cadastrados com sucesso | `lib/catalogApi.js` |

`app_errors` é a métrica que traduz o SLO de erros: a nativa `http_req_failed`
também conta 4xx, que podem ser causados pelo próprio teste.

### 11. Carga com modelo fechado (quantidade de VUs)

**Arquivo:** `test/k6/config/options.js` → `closedScenario` (cenário `carga_fechada`)

```javascript
executor: 'ramping-vus',
exec: 'jornadaDeCompra',
```

Executor `ramping-vus`: a carga é o número de usuários virtuais (até 15). Cada VU só
começa uma nova jornada quando termina a anterior; se a API fica lenta, o throughput cai.
Executa a jornada completa: catálogo → cadastro de novo cliente → checkout → (20%) admin
cadastra produto.

### 12. Carga com modelo aberto (throughput)

**Arquivo:** `test/k6/config/options.js` → `openScenario` (cenário `carga_aberta`)

```javascript
executor: 'ramping-arrival-rate',
exec: 'navegacaoECheckout',
startRate: 5, timeUnit: '1s',
preAllocatedVUs: 30, maxVUs: 80,
stages: [ /* 5 -> 40 iterações/s, mantém, volta a 0 */ ],
```

Executor `ramping-arrival-rate`: a carga é a quantidade de iterações iniciadas por
segundo, independentemente do tempo de resposta. Se a API fica lenta, o k6 aloca mais
VUs (até `maxVUs`) para manter a taxa. No dashboard dá para ver os VUs subindo até 80
quando a latência piora. Executa navegação no catálogo e, em 35% das iterações, checkout.

Por padrão os dois modelos rodam em sequência (o aberto começa com `startTime` depois
do fechado). `-e SCENARIO=closed` ou `-e SCENARIO=open` roda só um deles.

### 13. Modularização

**Pasta:** `test/k6/`

O arquivo de teste (`tests/ecommerce-load.test.js`) só junta as peças; cada
responsabilidade fica num módulo:

| Módulo | Responsabilidade |
|---|---|
| `config/` | Ambiente, nomes de endpoints, cenários e thresholds |
| `lib/` | Uma função por endpoint da API, com seus checks, sobre um cliente HTTP único |
| `scenarios/` | Jornadas de usuário montadas a partir das funções de `lib/` |
| `helpers/` | Geração de dados, think time, relatório final |
| `metrics/` | Métricas customizadas |
| `data/` | Massas de teste e carga via SharedArray |

Exemplo: para testar outro endpoint, basta criar a função em `lib/`, o nome em
`config/endpoints.js` (que já gera os thresholds dele) e chamá-la numa jornada.

### Extra: relatório por endpoint (`handleSummary`)

**Arquivo:** `test/k6/helpers/summary.js`

Ao final, o `handleSummary` monta uma tabela por endpoint comparando com o SLO,
mostra no terminal e grava `reports/endpoints-slo.md` e `reports/summary.json`.

---

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Login usado no `setup()` |
| `SCENARIO` | `all` | `all`, `closed` ou `open` |
| `CLOSED_VUS` | `15` | VUs no platô do modelo fechado |
| `CLOSED_RAMP_UP` / `CLOSED_STEADY` / `CLOSED_RAMP_DOWN` | `30s` / `1m` / `20s` | Duração das etapas do modelo fechado |
| `OPEN_START_RATE` / `OPEN_PEAK_RATE` | `5` / `40` | Iterações por segundo no início e no pico do modelo aberto |
| `OPEN_RAMP_UP` / `OPEN_STEADY` / `OPEN_RAMP_DOWN` | `40s` / `1m` / `20s` | Duração das etapas do modelo aberto |
| `OPEN_PRE_VUS` / `OPEN_MAX_VUS` | `30` / `80` | VUs pré-alocados e máximo do modelo aberto |
| `THINK_MIN` / `THINK_MAX` | `0.5` / `2` | Intervalo do think time em segundos |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | SLO usado nos thresholds e no relatório |

---

## Resultados e endpoints fora do SLO (bônus)

Execução de referência: 11.203 requests em 4 min 04 s (até ~90 req/s).
Dashboard em `reports/dashboard.html`; tabela completa em `reports/endpoints-slo.md`.

| Endpoint | Requests | Média | p95 | Erros 5xx | Situação |
|---|---:|---:|---:|---:|---|
| GET /products | 1.683 | **1.098,5 ms** | 2.501,2 ms | 0,00% | ❌ latência |
| GET /search/products | 1.683 | **1.359,6 ms** | 2.002,2 ms | 0,00% | ❌ latência |
| POST /orders | 746 | 51,6 ms | 52,4 ms | **89,41%** | ❌ erros |
| GET /orders | 746 | 51,1 ms | 51,9 ms | **30,56%** | ❌ erros |
| demais 11 endpoints | — | 0,4 ms a 20 ms | — | 0,00% | ✅ |

A lentidão e os erros dependem da **carga total na API**, não do endpoint chamado:
com a API ociosa os quatro respondem em ~50 ms e sem erro.

![Latência por endpoint x carga](evidencias/latencia.png)

![Erros por endpoint x carga](evidencias/erros.png)

O documento de evidências do bônus detalha as requests, as métricas, a reprodução
manual e a confirmação pelo log do servidor. Os scripts usados estão em `evidencias/`:

- `analyze.py`: gera os gráficos a partir de `k6 run --out json=reports/metrics.json ...`
- `repro.py`: dispara as requests isoladas e mostra status e tempo
- `bg.js`: gera ~80 req/s de fundo para a reprodução manual
