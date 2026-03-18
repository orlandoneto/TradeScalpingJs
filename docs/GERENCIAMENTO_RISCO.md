# 🛡️ Gerenciamento de Risco

Documento completo sobre todas as funcionalidades de gerenciamento de risco implementadas no bot.

## 📋 Resumo Executivo

O bot possui um **sistema robusto de gerenciamento de risco** com múltiplas camadas de proteção:

✅ **6 Regras Fixas de Segurança** (validação obrigatória)  
✅ **Limite de Capital por Posição** (25% máximo)  
✅ **Validação de Capital Disponível** (antes de executar)  
✅ **Score Mínimo** (filtro de qualidade)  
✅ **Fechamento Automático** (70% do lucro)  
✅ **Proteção em Modo TEST** (não executa ordens reais)  

## 🛡️ Camadas de Proteção

### Camada 1: Regras Fixas de Segurança

**LOCALIZAÇÃO**: `src/strategies/boxSpread/safetyRules.ts`

Essas regras são **CRÍTICAS** e bloqueiam qualquer operação que não as atenda.

#### 1. Eventos Econômicos ⚠️

**Regra**: Não opera nas 24h anteriores a eventos CPI/FED

**Status**: ✅ Preparado (configurável)

```typescript
// Bloqueia se houver evento econômico em 24h
if (hoursUntilEvent < 24) {
  BLOCKED
}
```

**Motivo**: Eventos econômicos causam volatilidade extrema que pode quebrar a estratégia.

#### 2. CALL ITM (In-The-Money) ❌

**Regra**: Não vende CALL ITM

**Condição**: Se `callStrike < spotPrice`, bloqueia.

```typescript
if (callShortStrike < spotPrice) {
  BLOCKED: "CALL short ITM"
}
```

**Motivo**: CALL ITM tem risco ilimitado se o preço subir.

**Status**: ✅ Implementado e validado automaticamente

#### 3. Distância PUT vs CALL ⚖️

**Regra**: PUT não pode estar mais distante que 1,5x da CALL

**Condição**: Se `putDistance > callDistance * 1.5`, bloqueia.

```typescript
const maxPutDistance = callDistance * 1.5;
if (putDistance > maxPutDistance) {
  BLOCKED: "PUT muito distante"
}
```

**Motivo**: Evita assimetria excessiva de risco.

**Configuração**: `CONFIG.safety.maxPutCallDistanceRatio = 1.5`

**Status**: ✅ Implementado

#### 4. Perda Máxima 💰

**Regra**: Custo máximo < 1% do capital

**Limite**: 1% do capital total = ~170 USDT (para capital de 17.000)

```typescript
const maxAllowedLoss = capitalTotal * 0.01; // 1%
if (box.cost > maxAllowedLoss) {
  BLOCKED: "Custo excede perda máxima permitida"
}
```

**Motivo**: Limita perda máxima teórica em cada operação.

**Configuração**: `CONFIG.safety.maxLossPct = 0.01` (1%)

**Status**: ✅ Implementado

#### 5. Prêmio Mínimo 💎

**Regra**: Prêmio (lucro máximo) ≥ 100 USDT

```typescript
if (box.maxProfit < 100) {
  BLOCKED: "Prêmio muito baixo"
}
```

**Motivo**: Garante que operação compensa taxas, riscos e esforço.

**Configuração**: `CONFIG.safety.minPremium = 100`

**Status**: ✅ Implementado

#### 6. Fechamento de Posição 🎯

**Regra**: Fecha posição ao atingir 70% do prêmio

```typescript
if (currentProfit >= maxProfit * 0.70) {
  CLOSE_POSITION
}
```

**Motivo**: Garante lucro antes do vencimento, reduz risco de reversão.

**Configuração**: `CONFIG.safety.closePositionAtProfitPct = 0.70` (70%)

**Status**: ✅ Função implementada (aplicada quando execução automática estiver ativa)

### Camada 2: Limite de Capital por Posição

**LOCALIZAÇÃO**: `src/strategies/boxSpread/BoxSpreadStrategy.ts`

**Regra**: Máximo 25% do capital por posição

```typescript
const maxCapital = CONFIG.capitalTotal * CONFIG.maxCapitalPerBoxPct; // 25%
if (box.cost > maxCapital) {
  REJECTED: "Custo excede capital máximo permitido"
}
```

**Configuração**: `CONFIG.maxCapitalPerBoxPct = 0.25` (25%)

**Status**: ✅ Implementado

### Camada 3: Validação de Capital Disponível

**LOCALIZAÇÃO**: `src/execution/ExecutionManager.ts`

**Regra**: Verifica capital disponível antes de executar

```typescript
const openPositions = positionManager.getOpenPositions();
const usedCapital = openPositions.reduce((sum, pos) => sum + pos.actualCost, 0);
const availableCapital = CONFIG.capitalTotal - usedCapital;

if (box.cost > availableCapital) {
  BLOCKED: "Capital insuficiente"
}
```

**Motivo**: Evita alocar mais capital do que está disponível.

**Status**: ✅ Implementado

### Camada 4: Score Mínimo

**LOCALIZAÇÃO**: `src/strategies/boxSpread/BoxSpreadStrategy.ts`

**Regra**: Score mínimo de 70 (0-100) para considerar operação

```typescript
if (result.score < CONFIG.minScoreToTrade) {
  REJECTED // Score muito baixo
}
```

**Motivo**: Filtra apenas oportunidades de alta qualidade.

**Configuração**: `CONFIG.minScoreToTrade = 70`

**Status**: ✅ Implementado

### Camada 5: Proteção de Ambiente

**LOCALIZAÇÃO**: `src/execution/bybit/BybitExecutionService.ts`

**Regra**: Modo TEST não executa ordens reais

```typescript
if (ENVIRONMENT === "test") {
  return { success: false, error: "Execução desabilitada em modo test" };
}
```

**Motivo**: Previne execuções acidentais durante desenvolvimento/testes.

**Status**: ✅ Implementado

## 📊 Fluxo de Validação Completo

```
1. Scanner encontra oportunidade
   ↓
2. Calcula estrutura do box
   ↓
3. CALCULA SCORE (Matemático + ML)
   ↓
4. ⚠️ VALIDA REGRAS DE SEGURANÇA (6 regras)
   ├─→ Eventos econômicos
   ├─→ CALL ITM
   ├─→ Distância PUT/CALL
   ├─→ Perda máxima (1%)
   ├─→ Prêmio mínimo (100 USDT)
   └─→ Se QUALQUER falhar → BLOQUEIA ❌
   ↓
5. VALIDA SCORE MÍNIMO (>= 70)
   ├─→ Se < 70 → REJEITA ❌
   ↓
6. VALIDA CAPITAL POR POSIÇÃO (<= 25%)
   ├─→ Se exceder → REJEITA ❌
   ↓
7. VALIDA CAPITAL DISPONÍVEL
   ├─→ Se insuficiente → BLOQUEIA ❌
   ↓
8. VALIDA AMBIENTE (TEST vs PRODUCTION)
   ├─→ Se TEST → BLOQUEIA ❌
   ↓
9. APROVADO ✅
   ↓
10. (Se AUTO_EXECUTE) Executa ordem
   ↓
11. (Durante operação) Monitora lucro
   ↓
12. (Se lucro >= 70%) Fecha posição automaticamente
```

## ⚙️ Configurações

### Configurações de Risco (`src/config/env.ts`)

```typescript
export const CONFIG = {
  // Capital total disponível
  capitalTotal: 17000,

  // Máximo 25% do capital por posição
  maxCapitalPerBoxPct: 0.25,

  // Score mínimo (0-100)
  minScoreToTrade: 70,
};

export const SAFETY_CONFIG = {
  // Perda máxima = 1% do capital
  maxLossPct: 0.01,

  // Prêmio mínimo = 100 USDT
  minPremium: 100,

  // Fecha posição ao atingir 70% do lucro
  closePositionAtProfitPct: 0.70,

  // Bloqueia 24h antes de eventos econômicos
  hoursBeforeEconomicEvent: 24,

  // PUT não pode estar 1.5x mais distante que CALL
  maxPutCallDistanceRatio: 1.5,
};
```

## 📈 Exemplo Prático

### Cenário: Bot encontra Box Spread

**Box encontrado**:
- Par: BTC
- Strikes: 59000 - 60000
- Custo: $150
- Lucro esperado: $850
- Score: 75

**Validações**:

1. ✅ **Regras de Segurança**:
   - ✅ Sem evento econômico próximo
   - ✅ CALL não está ITM (60000 > spot 59500)
   - ✅ PUT não está muito distante
   - ✅ Custo ($150) < 1% capital ($170)
   - ✅ Prêmio ($850) >= 100 USDT

2. ✅ **Score**: 75 >= 70

3. ✅ **Capital por Posição**: $150 <= 25% ($4,250)

4. ✅ **Capital Disponível**: $150 <= $15,000 disponível

5. ✅ **Ambiente**: PRODUCTION (não TEST)

**Resultado**: ✅ **APROVADO PARA EXECUÇÃO**

### Cenário: Box Rejeitado

**Box encontrado**:
- Par: ETH
- Strikes: 2900 - 3000
- Custo: $200
- Lucro esperado: $50
- Score: 65

**Validações**:

1. ❌ **Regra 5 Falhou**: Prêmio ($50) < 100 USDT
2. ❌ **Score**: 65 < 70

**Resultado**: ❌ **BLOQUEADO** (múltiplas regras falharam)

## 🔒 Limitações e Riscos

### Riscos Controlados ✅

- ✅ Perda máxima por operação limitada a 1% do capital
- ✅ Capital total nunca excedido
- ✅ Posições assimétricas bloqueadas
- ✅ CALL ITM bloqueada (risco ilimitado)

### Riscos Conhecidos ⚠️

1. **Risco de Liquidez**: Se mercado ficar ilíquido, pode não conseguir fechar posição
   - **Mitigação**: Usar vencimentos próximos (7-30 dias)

2. **Risco de Execução**: Preços podem mudar entre análise e execução
   - **Mitigação**: Ordens de mercado para melhor preenchimento

3. **Eventos Econômicos**: Atualmente não integrado com calendário real
   - **Mitigação**: Pode ser configurado manualmente em `CONFIG`

4. **Múltiplas Posições**: Auto-roll pode criar várias posições rapidamente
   - **Mitigação**: Limite de 25% por posição ajuda, mas monitore total

## 📝 Recomendações

### Para Uso Seguro

1. ✅ **Comece com modo TEST**: Teste todas as funcionalidades antes
2. ✅ **Capital pequeno inicialmente**: Teste com capital reduzido
3. ✅ **AUTO_EXECUTE=false**: Execute manualmente primeiro
4. ✅ **Monitore regularmente**: Verifique posições abertas
5. ✅ **Ajuste limites**: Ajuste `maxCapitalPerBoxPct` conforme necessário

### Configuração Recomendada

```typescript
// Conservadora
capitalTotal: 10000
maxCapitalPerBoxPct: 0.20  // 20% por posição
minScoreToTrade: 75        // Score mais alto
maxLossPct: 0.01           // 1% (mantém)

// Agressiva (cuidado!)
capitalTotal: 17000
maxCapitalPerBoxPct: 0.30  // 30% por posição
minScoreToTrade: 70        // Score padrão
maxLossPct: 0.02           // 2% (dobro)
```

## 🎯 Resumo

O bot possui **gerenciamento de risco robusto** com:

- ✅ **6 regras fixas de segurança** (validação obrigatória)
- ✅ **Limite de capital por posição** (25% máximo)
- ✅ **Validação de capital disponível** (antes de executar)
- ✅ **Score mínimo** (filtro de qualidade)
- ✅ **Fechamento automático** (70% do lucro)
- ✅ **Proteção em modo TEST** (não executa ordens reais)

**Todas as validações são aplicadas ANTES de qualquer execução**, garantindo máxima proteção do capital.

