<details open>
<summary><b>Language / Idioma: English</b></summary>

## What is this?
`TradeScalpingJs` is an **Options Box Spread scanner** (Box Spread) designed for **BTC/ETH** with a modular architecture. It looks for 4-leg box structures and decides whether an opportunity is worth trading.

## Emphasis: AI/ML (score-based)
- Includes an **ML system** (classic ML, not heavy deep learning) with **Logistic Regression** and **Random Forest** to predict box quality.
- The pipeline extracts features (example: current IV, historical IV, IV skew, recent range, funding rate, volume, time to expiry, and box characteristics) and produces an **ML score**.
- The final decision can combine **mathematical score** and **ML score** using environment variables like `ML_ENABLED` and `ML_WEIGHT`.
- Historical runs are stored in **SQLite** (see `data/`).

## Key features
- Scans expiries and builds a full **Box Spread** (4 points).
- Computes fixed payout and a math score.
- Uses ML score to improve entry selection.
- Supports multiple strategies isolated via a registry (strategy pattern).

## Run (safe workflow)
This project supports environment-based execution:
- `npm install`
- `npm run dev:test` (test / mock mode)
- `npm run dev:prod` (production / real Bybit mode, configured via env)

## Safety
Trading automation is risky. Start in test/mock mode, validate outputs manually, and only then enable production trading.

</details>

<details>
<summary><b>Idioma: Português (Brasil)</b></summary>

# 📦 Options Box Scanner - MVP Profissional

Scanner de estratégias de opções (Box Spread) para BTC/ETH com arquitetura escalável e suporte a múltiplas estratégias isoladas.

## 🎯 Funcionalidades Atuais

✅ Lê mercado (mock / Bybit real via REST API)  
✅ Varre vencimentos 7 / 15 / 30  
✅ Monta box de 4 pontas (Box Spread completo)  
✅ Calcula lucro fixo  
✅ Calcula score matemático  
✅ Decide se vale ou não operar  
✅ Mostra tudo para confirmação manual  
✅ **Arquitetura escalável para múltiplas estratégias**  
✅ **Estratégias isoladas e modulares**  
✅ **Sistema de Machine Learning completo (Logistic Regression, Random Forest)**  
✅ **Coleta e armazenamento de dados históricos (SQLite)**  
✅ **Regras fixas de segurança para proteção de capital**  

## 🚧 Status das Funcionalidades

✅ **Enviar ordens reais** - IMPLEMENTADO (configurável via `.env`)  
✅ **Auto-roll** - IMPLEMENTADO (renovação automática de posições)  
❌ Multi-conta  
✅ **Integração com Bybit real (REST)** - IMPLEMENTADO  
✅ **Gerenciamento de posições** - IMPLEMENTADO  

## 📁 Estrutura do Projeto

```
src/
 ├── config/
 │    └── env.ts                    # Configurações globais
 ├── types/
 │    └── market.ts                 # Tipos compartilhados (opções, mercado)
 ├── market/
 │    ├── marketData.mock.ts        # Mock de dados (desenvolvimento)
 │    ├── marketDataProvider.ts     # Provider que escolhe mock ou Bybit
 │    └── bybit/
 │         └── BybitMarketService.ts # Integração com API Bybit real
 ├── strategies/
 │    ├── base/
 │    │    └── IStrategy.ts         # Interface base para estratégias
 │    ├── strategyRegistry.ts       # Registro e gerenciamento de estratégias
 │    └── boxSpread/                # Estratégia Box Spread (isolada)
 │         ├── types.ts             # Tipos específicos do Box Spread
 │         ├── calculator.ts        # Cálculo da estrutura do box
 │         ├── scoreEngine.ts       # Motor de score matemático
 │         ├── scanner.ts           # Scanner de oportunidades
 │         ├── aiModel.ts           # Modelo de IA (preparado para futuro)
 │         └── BoxSpreadStrategy.ts # Classe principal da estratégia
 └── index.ts                       # Orquestrador principal
```

## 🏗️ Arquitetura

### Design Pattern: Strategy Pattern + Registry Pattern

- **Interface Base (`IStrategy`)**: Todas as estratégias implementam esta interface
- **Isolamento**: Cada estratégia está em sua própria pasta, totalmente independente
- **Registro**: Estratégias são registradas em `strategyRegistry.ts`
- **Escalável**: Adicionar nova estratégia = criar nova pasta + registrar

### Como Adicionar Nova Estratégia

1. Criar pasta em `src/strategies/novaEstrategia/`
2. Implementar arquivos:
   - `types.ts` - Tipos específicos
   - `calculator.ts` - Lógica de cálculo
   - `scoreEngine.ts` - Sistema de score
   - `scanner.ts` - Scanner de oportunidades
   - `aiModel.ts` - Modelo de IA (opcional)
   - `NovaEstrategiaStrategy.ts` - Classe principal (implementa `IStrategy`)
3. Registrar em `src/strategies/strategyRegistry.ts`
4. Adicionar nome em `CONFIG.activeStrategies` em `src/config/env.ts`

Ver `docs/ADDING_STRATEGY.md` para guia detalhado.

## 🚀 Como Usar

```bash
# Instalar dependências
npm install

# Desenvolvimento (executa diretamente com ts-node)
npm run dev

# Build (compila TypeScript)
npm run build

# Executar (executa código compilado)
npm start

# Watch mode (recompila automaticamente)
npm run watch
```

### Executando o Bot

**Comandos disponíveis**:

```bash
npm run dev:test   # Modo TEST (dados mockados, sem risco)
npm run dev:prod   # Modo PRODUCTION (dados reais Bybit)
```

**Importante**: 
- Arquivos `.env.test` e `.env.production` já estão configurados
- Não precisa editar manualmente
- Use o comando correto para cada ambiente

Ver `docs/GUIA_DE_USO.md` para guia completo.

## ⚙️ Configuração

### Rápida (Arquivos .env)

Arquivos `.env.test` e `.env.production` já estão configurados. Basta usar:
- `npm run dev:test` para test
- `npm run dev:prod` para production

### Avançada (Código)

Edite `src/config/env.ts` para ajustar parâmetros:

- `capitalTotal`: Capital total disponível
- `maxCapitalPerBoxPct`: Percentual máximo por operação (padrão: 1% - conservador)
- `allowMultiplePositions`: Permitir múltiplas posições (padrão: false - single box)
- `minScoreToTrade`: Score mínimo para considerar (0-100)
- `targetPairs`: Pares alvo (BTC, ETH, etc)
- `expiriesDays`: Vencimentos a analisar
- `activeStrategies`: Estratégias ativas (ex: ["boxSpread"])

**Configuração padrão**: Single box mode com 1% do capital (conservador).

Ver `docs/CONFIGURACAO_CAPITAL.md` para detalhes sobre capital e `docs/GUIA_DE_USO.md` para configuração completa.

## 📚 Documentação do Código

Todo o código está **extensivamente comentado** para facilitar compreensão:

- **Comentários de arquivo**: Explicam propósito e conceitos
- **Comentários de função**: Descrevem parâmetros, retorno e exemplos
- **Comentários inline**: Explicam lógica complexa e fórmulas
- **TODO**: Marcações para melhorias futuras

## 🤖 Modelos de IA

Cada estratégia pode ter seu próprio modelo de IA:

- Estrutura preparada em `strategies/[estrategia]/aiModel.ts`
- Modelo pode complementar ou substituir score matemático
- Integração futura com TensorFlow.js, ONNX, ou APIs de ML

## 📝 Conceitos Importantes

### Box Spread

Estratégia sem risco direcional que combina 4 opções:
- Long CALL K1 + Short CALL K2 + Long PUT K2 + Short PUT K1
- Onde K1 < K2
- Lucro fixo garantido = (K2 - K1) - custo

### Score Matemático

Score de 0-100 que avalia qualidade da oportunidade baseado em:
- Retorno anualizado
- Skew de volatilidade
- Custo relativo
- Lucro absoluto

## 🔒 Segurança

- Execução real está mockada (segurança)
- Confirmação manual obrigatória (Fase 1)
- Validações de capital e limites
- Erros tratados graciosamente

## 📄 Licença

MIT

</details>
