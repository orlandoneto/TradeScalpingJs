# 🔌 Integração com Bybit Real

Este documento explica como configurar e usar a integração real com a Bybit API.

## 📋 Pré-requisitos

- Conta na Bybit (não é necessário para dados públicos)
- Node.js instalado
- Bibliotecas instaladas: `bybit-api`, `dotenv`

## 🔑 Configuração

### 1. Criar arquivo `.env`

Copie o arquivo `.env.example` para `.env`:

```bash
cp .env.example .env
```

### 2. Configurar Variáveis de Ambiente

Edite o arquivo `.env`:

```env
# FONTE DE DADOS
# Opções: "mock" (dados falsos) ou "bybit" (dados reais)
MARKET_DATA_SOURCE=bybit

# BYBIT CONFIGURATION
# Para dados públicos (somente leitura), NÃO precisa de API key
BYBIT_TESTNET=false

# Deixe vazio para dados públicos
BYBIT_API_KEY=
BYBIT_API_SECRET=
```

### 3. API Keys (Opcional)

**IMPORTANTE**: Para modo **SOMENTE LEITURA** (dados públicos), você **NÃO precisa** de API keys!

API keys são necessárias apenas se você quiser:
- Acessar dados privados da conta
- Enviar ordens (não implementado ainda)
- Acessar histórico de ordens

Para obter API keys (se necessário):
1. Acesse https://www.bybit.com/app/user/api-management
2. Crie uma nova API key
3. **IMPORTANTE**: Configure permissões apenas de LEITURA se for usar para análise
4. Copie a API Key e Secret para o arquivo `.env`

## 🚀 Uso

### Modo Mock (Desenvolvimento)

Para desenvolvimento e testes, use dados mockados:

```env
MARKET_DATA_SOURCE=mock
```

Não requer conexão com a Bybit.

### Modo Bybit Real

Para usar dados reais da Bybit:

```env
MARKET_DATA_SOURCE=bybit
BYBIT_TESTNET=false  # false = produção, true = testnet
```

Execute normalmente:

```bash
npm run dev
```

## 📊 Endpoints Utilizados

O sistema usa os seguintes endpoints da Bybit (modo somente leitura):

1. **GET /v5/market/tickers** - Busca preço spot atual
2. **GET /v5/public/instruments-info** - Lista instrumentos de opções disponíveis
3. **GET /v5/market/tickers** (category: option) - Preços atuais das opções

Todos são endpoints públicos, não requerem autenticação.

## 🔄 Fallback Automático

Se houver erro ao conectar com a Bybit, o sistema automaticamente:
1. Exibe erro no console
2. Usa dados mockados como fallback
3. Continua executando normalmente

Isso garante que o sistema sempre funcione, mesmo com problemas de conexão.

## 🧪 Testnet

Para testar sem usar dados reais de produção:

```env
MARKET_DATA_SOURCE=bybit
BYBIT_TESTNET=true
```

**Nota**: Testnet pode ter dados limitados ou diferentes de produção.

## ⚠️ Limitações Atuais

1. **Dados de Opções**: A implementação atual busca todas as opções disponíveis e filtra por vencimento
2. **Performance**: Pode ser mais lento que mock (requer chamadas à API)
3. **Rate Limits**: Bybit tem limites de requisições por segundo
4. **Erros de Rede**: Implementado fallback automático para mock

## 🔍 Debug

Para ver logs detalhados de conexão com Bybit, verifique o console durante execução.

Erros comuns:
- **"No ticker found"**: Par não encontrado na Bybit
- **"No expiries found"**: Nenhuma opção disponível para o par
- **"API error"**: Problema de conexão ou formato de dados

## 📚 Documentação Bybit

- API Docs: https://bybit-exchange.github.io/docs/v5/
- Biblioteca: https://github.com/tiagosiebler/bybit-api

