# 📖 Guia de Uso Completo

Guia completo para configurar e usar o bot de trading de opções.

## 📋 Índice

1. [Instalação](#instalação)
2. [Configuração](#configuração)
3. [Executando o Bot](#executando-o-bot)
4. [Arquivos .env](#arquivos-env)
5. [Configurações Avançadas](#configurações-avançadas)
6. [Troubleshooting](#troubleshooting)

## 🚀 Instalação

### Pré-requisitos

- **Node.js** 18+ instalado
- **npm** ou **yarn** para gerenciar dependências
- Conta na **Bybit** (opcional - apenas para dados reais)

### Passos

```bash
# 1. Instalar dependências
npm install

# 2. Arquivos .env já estão criados (.env.test e .env.production)
# Não precisa fazer nada adicional!
```

## ⚙️ Configuração

### Arquivos .env Separados

O projeto usa **2 arquivos .env separados**:

- **`.env.test`** → Configurações de TEST (dados mockados)
- **`.env.production`** → Configurações de PRODUCTION (dados reais)

**Você NÃO precisa editar manualmente!** Use os comandos específicos.

### Configurações Principais

As configurações principais já estão prontas nos arquivos:

#### `.env.test` (Modo TEST)
```env
ENVIRONMENT=test
MARKET_DATA_SOURCE=mock
BYBIT_TESTNET=true
```

#### `.env.production` (Modo PRODUCTION)
```env
ENVIRONMENT=production
MARKET_DATA_SOURCE=bybit
BYBIT_TESTNET=false
BYBIT_API_KEY=sua_key
BYBIT_API_SECRET=seu_secret
```

**Nota**: As credenciais Bybit já estão configuradas no `.env.production`.

## 🎮 Executando o Bot

### Comandos Disponíveis

| Comando | O que faz | Arquivo .env usado |
|---------|-----------|-------------------|
| `npm run dev:test` | Executa em modo TEST | `.env.test` |
| `npm run dev:prod` | Executa em modo PRODUCTION | `.env.production` |
| `npm run dev` | Executa (fallback) | `.env` (se existir) |

### Modo TEST (Recomendado para começar)

```bash
npm run dev:test
```

**Características**:
- ✅ Dados mockados (BTC ~60000, ETH ~3000)
- ✅ Sem risco
- ✅ Não precisa conexão
- ✅ Ideal para testes e desenvolvimento

### Modo PRODUCTION

```bash
npm run dev:prod
```

**Características**:
- ⚠️ Dados reais da Bybit
- ⚠️ Modo somente leitura (não envia ordens)
- ⚠️ Requer conexão com internet
- ⚠️ Use apenas quando tiver certeza

**⚠️ IMPORTANTE**: 
- O bot está em modo **SOMENTE LEITURA**
- **NÃO envia ordens** automaticamente
- Requer **confirmação manual** para qualquer ação

## 📁 Arquivos .env

### Diferenças

| Arquivo | Quando Usar | ENVIRONMENT | Dados |
|---------|-------------|-------------|-------|
| `.env.test` | Desenvolvimento/Testes | `test` | Mockados |
| `.env.production` | Produção Real | `production` | Reais (Bybit) |
| `.env` | Fallback (não recomendado) | Variável | Depende |

### Como Funciona

O código carrega automaticamente o arquivo correto:

- `npm run dev:test` → Carrega `.env.test`
- `npm run dev:prod` → Carrega `.env.production`

### Editando Configurações

Se precisar ajustar configurações:

**Test**:
```bash
# Edite o arquivo
notepad .env.test
```

**Production**:
```bash
# Edite o arquivo
notepad .env.production
```

**⚠️ IMPORTANTE**: Todos os arquivos `.env*` estão no `.gitignore` (não vão para o git). Suas credenciais estão seguras.

## 📊 O que o Bot Faz

1. **Escaneia mercado**: Busca oportunidades de Box Spread
2. **Calcula scores**: Avalia qualidade de cada oportunidade (matemático + ML)
3. **Valida regras**: Verifica regras de segurança
4. **Mostra resultados**: Exibe oportunidades aprovadas
5. **Aguarda confirmação**: Requer confirmação manual (não executa automaticamente)

### Saída do Bot

```
🚀 Iniciando scanner de oportunidades...

📦 OPORTUNIDADE ENCONTRADA (BOXSPREAD)
--------------------------------------------------
Par: BTC
Vencimento: 7 dias
Score: 70.00
Strikes: 59000 - 60000
Custo: $150.00
Lucro máximo: $850.00
Retorno anualizado: 29547.62%

✅ Status: AGUARDANDO CONFIRMAÇÃO
📝 Motivo: Aguardando confirmação manual - Todas as regras de segurança passaram
```

## ⚙️ Configurações Avançadas

### Editar Parâmetros do Bot

Edite `src/config/env.ts`:

```typescript
export const CONFIG = {
  capitalTotal: 17000,              // Capital total
  maxCapitalPerBoxPct: 0.25,        // 25% máximo por box
  minScoreToTrade: 70,              // Score mínimo (0-100)
  targetPairs: ["BTC", "ETH"],      // Pares alvo
  expiriesDays: [7, 15, 30],        // Vencimentos em dias
  activeStrategies: ["boxSpread"],  // Estratégias ativas
};
```

### Machine Learning

Configurações ML no `.env`:

```env
ML_ENABLED=true          # Habilitar ML
ML_WEIGHT=0.5           # 50% ML + 50% matemático
ML_MIN_TRAINING_EXECUTIONS=50
ML_RETRAIN_INTERVAL=100
```

## 🔐 Segurança

### Regras de Segurança Implementadas

O bot possui regras fixas que **SALVAM SEU CAPITAL**:

1. ❌ Não opera antes de eventos CPI/FED
2. ❌ Não vende CALL ITM
3. ❌ PUT nunca mais distante que 1,5x da CALL
4. ❌ Perda máxima < 1% do capital (~170 USDT)
5. ❌ Prêmio mínimo ≥ 100 USDT
6. ✅ Fecha posição ao atingir 70-80% do prêmio

Se **QUALQUER** regra falhar, a operação é **BLOQUEADA**.

### Modo Somente Leitura

- ✅ O bot **NÃO envia ordens** automaticamente
- ✅ Apenas **lê dados** do mercado
- ✅ Requer **confirmação manual** para qualquer ação
- ✅ Execução real está **mockada** (não implementada)

## 🐛 Troubleshooting

### Erro: "No ticker found"

**Causa**: Par não encontrado na Bybit  
**Solução**: Verifique se o par está correto (BTC, ETH)

### Erro: "Dados insuficientes para treinamento"

**Causa**: Modelo ML precisa de mais dados  
**Solução**: Normal, o bot usará apenas score matemático até ter dados suficientes

### Erro: "API error"

**Causa**: Problema de conexão com Bybit  
**Solução**: Verifique internet, ou use `npm run dev:test`

### Bot não encontra oportunidades

**Causa**: Filtros muito restritivos  
**Solução**: Ajuste `minScoreToTrade` ou regras de segurança em `src/config/env.ts`

### Bot não está usando dados reais mesmo com production

**Causa**: Arquivo `.env.production` não está sendo lido  
**Solução**: Use `npm run dev:prod` (não `npm run dev`)

## 📋 Checklist Antes de Usar em Produção

- [ ] Testei em modo test primeiro (`npm run dev:test`)
- [ ] Entendo que o bot está em modo somente leitura
- [ ] Revisei regras de segurança
- [ ] Ajustei capital e limites conforme necessário (`src/config/env.ts`)
- [ ] Entendo os riscos envolvidos
- [ ] Credenciais Bybit configuradas corretamente

## 📚 Documentação Adicional

- **Estratégias e Lógicas**: `docs/INTELIGENCIA_ESTRATEGIAS.md`
- **Tecnologias**: `docs/TECNOLOGIAS.md`
- **Integração Bybit**: `docs/BYBIT_INTEGRATION.md`
- **Machine Learning**: `docs/ML_SYSTEM.md`
- **Arquitetura**: `docs/ARCHITECTURE.md`
