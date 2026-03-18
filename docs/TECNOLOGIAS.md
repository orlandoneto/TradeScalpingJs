# 🛠️ Tecnologias e Organização do Projeto

Documentação completa sobre as tecnologias, bibliotecas e organização do código.

## 📦 Stack Tecnológica

### Core

- **Node.js** 18+ - Runtime JavaScript
- **TypeScript** 5.3+ - Linguagem principal (tipagem estática)
- **npm** - Gerenciador de pacotes

### Bibliotecas Principais

#### Trading & Exchange

- **`bybit-api`** (v4.4.4) - Integração com API Bybit
  - REST API para dados de mercado
  - WebSocket (preparado para futuro)
  - Suporte a opções

#### Machine Learning

- **`ml-logistic-regression`** (v2.0.0) - Regressão Logística
  - Classificação binária
  - Score de probabilidade (0-1)

- **`ml-random-forest`** (v2.1.0) - Random Forest
  - Regressão/Classificação
  - Robustez e não-linearidades

- **`ml-matrix`** (v6.12.1) - Operações matriciais
  - Dependência dos modelos ML

#### Banco de Dados

- **`better-sqlite3`** (v12.5.0) - SQLite para Node.js
  - Armazenamento de dados históricos
  - Dados de treinamento ML
  - Execuções e predições

#### Configuração

- **`dotenv`** (v17.2.3) - Gerenciamento de variáveis de ambiente
  - Carrega `.env`
  - Configurações sensíveis

#### Desenvolvimento

- **`ts-node`** (v10.9.2) - Executar TypeScript diretamente
- **`@types/node`** (v20.10.0) - Tipos TypeScript para Node.js
- **`@types/better-sqlite3`** (v7.6.13) - Tipos para SQLite
- **`@types/dotenv`** (v6.1.1) - Tipos para dotenv

## 📁 Organização do Projeto

```
options-box-scanner/
├── src/                          # Código fonte
│   ├── config/
│   │   └── env.ts               # Configurações globais
│   ├── types/
│   │   └── market.ts            # Tipos compartilhados
│   ├── market/
│   │   ├── marketData.mock.ts   # Mock de dados
│   │   ├── marketDataProvider.ts # Provider (mock/bybit)
│   │   └── bybit/
│   │       └── BybitMarketService.ts # Serviço Bybit
│   ├── strategies/
│   │   ├── base/
│   │   │   └── IStrategy.ts     # Interface base
│   │   ├── strategyRegistry.ts  # Registro de estratégias
│   │   └── boxSpread/           # Estratégia Box Spread
│   │       ├── types.ts
│   │       ├── calculator.ts
│   │       ├── scoreEngine.ts
│   │       ├── scanner.ts
│   │       ├── safetyRules.ts   # Regras de segurança
│   │       ├── aiModel.ts       # Integração ML
│   │       └── BoxSpreadStrategy.ts
│   ├── ml/                      # Sistema ML
│   │   ├── database.ts          # SQLite setup
│   │   ├── featureExtractor.ts  # Extração de features
│   │   ├── dataCollector.ts     # Coleta de dados
│   │   ├── models.ts            # Modelos ML
│   │   ├── modelTrainer.ts      # Treinamento
│   │   └── types.d.ts           # Declarações de tipos
│   └── index.ts                 # Entry point
├── docs/                        # Documentação
│   ├── GUIA_DE_USO.md
│   ├── TECNOLOGIAS.md
│   ├── INTELIGENCIA_ESTRATEGIAS.md
│   ├── ARCHITECTURE.md
│   ├── BYBIT_INTEGRATION.md
│   ├── ML_SYSTEM.md
│   └── ADDING_STRATEGY.md
├── data/                        # Dados (gerado automaticamente)
│   └── ml_data.db              # Banco SQLite
├── dist/                        # Código compilado (TypeScript → JavaScript)
├── node_modules/               # Dependências npm
├── .env                        # Variáveis de ambiente (não versionado)
├── .env.example               # Exemplo de .env
├── .gitignore                 # Arquivos ignorados pelo git
├── package.json               # Dependências e scripts
├── tsconfig.json              # Configuração TypeScript
└── README.md                  # Documentação principal
```

## 🏗️ Arquitetura

### Padrões de Design

#### 1. Strategy Pattern
- Cada estratégia implementa `IStrategy`
- Isolamento completo entre estratégias
- Fácil adicionar novas estratégias

#### 2. Registry Pattern
- Estratégias registradas centralmente
- Ativação/desativação via configuração
- Iteração uniforme sobre estratégias

#### 3. Provider Pattern
- `marketDataProvider` escolhe fonte (mock/bybit)
- Abstraction layer
- Fallback automático

#### 4. Factory Pattern
- Modelos ML criados via factory
- Treinamento centralizado
- Seleção automática do melhor modelo

### Módulos Principais

#### config/
Configurações globais centralizadas.

**env.ts**: 
- Carrega `.env`
- Define `CONFIG`, `BYBIT_CONFIG`, `SAFETY_CONFIG`, `ML_CONFIG`
- Validação de ambiente (test/production)

#### market/
Camada de abstração para dados de mercado.

**marketDataProvider.ts**:
- Escolhe entre mock e Bybit
- Fallback automático

**BybitMarketService.ts**:
- Integração REST com Bybit
- Busca preços spot e opções
- Parsing de dados

#### strategies/
Sistema de estratégias modular.

**base/IStrategy.ts**:
- Interface que todas estratégias implementam
- `scan()`, `decide()`, `getAIModel()`

**strategyRegistry.ts**:
- Registro e gerenciamento
- Ativação/desativação

**boxSpread/**:
- Estratégia completa isolada
- Cálculo, score, scanner, regras, ML

#### ml/
Sistema completo de Machine Learning.

**database.ts**:
- Setup SQLite
- Schema de tabelas
- Singleton pattern

**featureExtractor.ts**:
- Extração de 22 features
- Conversão para arrays
- Dados históricos

**dataCollector.ts**:
- Armazenamento de dados
- Execuções e resultados
- Labels para treinamento

**models.ts**:
- Logistic Regression
- Random Forest
- Predição

**modelTrainer.ts**:
- Treinamento automático
- Validação (80/20)
- Seleção de melhor modelo

## 🔄 Fluxo de Dados

```
index.ts
  ↓
strategyRegistry (inicializa estratégias)
  ↓
Para cada par + vencimento:
  ↓
strategy.scan()
  ↓
  marketDataProvider.getMarketData()
    ├─→ Mock (se test)
    └─→ BybitMarketService (se production)
  ↓
  scanner.scanBoxSpread()
    ├─→ calculateBoxSpread()
    ├─→ calculateBoxScore() [matemático + ML]
    └─→ storeMarketData() [coleta para ML]
  ↓
strategy.decide()
  ├─→ validateSafetyRules() [regras fixas]
  └─→ Retorna StrategyDecision
  ↓
Exibe oportunidades aprovadas
```

## 💾 Banco de Dados (SQLite)

### Tabelas

#### market_data
Armazena dados históricos de mercado.

```sql
- id (INTEGER PRIMARY KEY)
- timestamp (INTEGER)
- pair (TEXT)
- spot_price (REAL)
- iv_call (REAL)
- iv_put (REAL)
- iv_skew (REAL)
- volume_24h (REAL)
- funding_rate (REAL)
- price_range_7d (REAL)
- price_range_30d (REAL)
- created_at (INTEGER)
```

#### box_executions
Execuções de boxes com resultados (labels para ML).

```sql
- id (INTEGER PRIMARY KEY)
- timestamp (INTEGER)
- pair (TEXT)
- expiry_days (INTEGER)
- strike_low (REAL)
- strike_high (REAL)
- cost (REAL)
- max_profit_expected (REAL)
- actual_profit (REAL)
- profit_percentage (REAL)
- final_score (REAL)
- market_data_id (INTEGER, FK)
- created_at (INTEGER)
- closed_at (INTEGER)
```

#### ml_predictions
Predições feitas pelos modelos.

```sql
- id (INTEGER PRIMARY KEY)
- timestamp (INTEGER)
- box_execution_id (INTEGER, FK)
- model_type (TEXT)
- input_features (TEXT, JSON)
- predicted_score (REAL)
- predicted_best_expiry (INTEGER)
- predicted_put_aggressiveness (REAL)
- actual_score (REAL)
- created_at (INTEGER)
```

## 🔐 Segurança

### Ambiente Test vs Production

O projeto usa variável `ENVIRONMENT` no `.env`:

- **test**: Dados mockados, sem risco
- **production**: Dados reais, modo somente leitura

**Validação automática**:
- Se `ENVIRONMENT=test`, força `MARKET_DATA_SOURCE=mock`
- Se `ENVIRONMENT=production`, permite `MARKET_DATA_SOURCE=bybit`

### Modo Somente Leitura

- Bot não envia ordens
- Apenas leitura de dados
- Confirmação manual obrigatória
- Execução real mockada

## 📊 Dependências

### Produção

```json
{
  "better-sqlite3": "^12.5.0",      // Banco de dados
  "bybit-api": "^4.4.4",            // API Bybit
  "dotenv": "^17.2.3",              // Configuração
  "ml-logistic-regression": "^2.0.0", // ML
  "ml-matrix": "^6.12.1",           // ML (dep)
  "ml-random-forest": "^2.1.0"      // ML
}
```

### Desenvolvimento

```json
{
  "@types/better-sqlite3": "^7.6.13",
  "@types/node": "^20.10.0",
  "@types/dotenv": "^6.1.1",
  "ts-node": "^10.9.2",
  "typescript": "^5.3.3"
}
```

## 🚀 Scripts NPM

```bash
npm run build    # Compila TypeScript → JavaScript
npm run dev      # Executa com ts-node (desenvolvimento)
npm start        # Executa código compilado (produção)
npm run watch    # Watch mode (recompila automaticamente)
```

## 📝 TypeScript

### Configuração (tsconfig.json)

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

### Características

- **Tipagem estática**: Erros detectados em compile-time
- **Interfaces**: Contratos claros entre módulos
- **Enums**: Valores constantes tipados
- **Generics**: Reutilização de código

## 🔄 Versionamento

- **Semantic Versioning** (semver)
- **Conventional Commits** recomendado
- Versão atual: `1.0.0`

