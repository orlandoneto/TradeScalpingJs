# 🧠 Inteligência do Bot: Estratégias e Lógicas

Documentação completa sobre a inteligência, lógicas e estratégias implementadas no bot.

## 🎯 Estratégia Principal: Box Spread

### Conceito

**Box Spread** é uma estratégia de opções **sem risco direcional** que busca lucro fixo através de arbitragem de preços.

### Estrutura

Box Spread combina **4 opções**:

1. **Long CALL K1** (compra CALL no strike inferior)
2. **Short CALL K2** (vende CALL no strike superior)
3. **Long PUT K2** (compra PUT no strike superior)
4. **Short PUT K1** (vende PUT no strike inferior)

Onde **K1 < K2** (strike inferior < strike superior)

### Cálculo do Lucro

```
Custo = CallLong(K1) - CallShort(K2) + PutLong(K2) - PutShort(K1)
Lucro Máximo = (K2 - K1) - Custo
```

**Resultado**: No vencimento, o payoff é sempre **(K2 - K1)**, independente do preço spot. Se o custo for menor que o spread, há lucro garantido.

### Por que Box Spread?

- ✅ **Sem risco direcional**: Lucro fixo garantido
- ✅ **Arbitragem**: Aproveita ineficiências de preços
- ✅ **Previsível**: Resultado conhecido no vencimento
- ✅ **Baixo risco**: Se executado corretamente

## 📊 Pares e Vencimentos

### Pares Ativos

- **BTC** (Bitcoin)
- **ETH** (Ethereum)

### Vencimentos Analisados

- **7 dias** (curto prazo)
- **15 dias** (médio prazo)
- **30 dias** (longo prazo)

### Configuração

Edite `src/config/env.ts`:

```typescript
targetPairs: ["BTC", "ETH"],
expiriesDays: [7, 15, 30],
```

## 🧮 Sistema de Score

O bot usa um **score combinado** (0-100) para avaliar oportunidades:

### Score = Score Matemático + Score ML

```
Score Final = (1 - mlWeight) * ScoreMatemático + mlWeight * ScoreML
```

### Score Matemático

Baseado em **4 fatores principais**:

#### 1. Retorno Anualizado (peso alto)

```
Score += min(annualizedReturn, 50) * 1.2
```

- Retornos altos são bons
- Capado em 50% para evitar distorções
- Multiplicador 1.2 para dar peso extra

#### 2. Skew de Volatilidade

```
Se ivPut > ivCall: Score += 10
```

- Skew positivo (PUT mais cara) é favorável
- PUTs vendidas (short) geram mais crédito
- Reduz custo do box

#### 3. Custo Relativo

```
Se cost > 0.95 * spreadWidth: Score -= 20
```

- Penaliza custos altos
- Se custo > 95% do spread, lucro muito baixo

#### 4. Lucro Absoluto

```
Se maxProfit < 30: Score -= 15
```

- Penaliza lucros muito baixos
- Mesmo com bom retorno, lucro absoluto baixo pode não compensar

### Score ML (Machine Learning)

Quando há dados suficientes (50+ execuções), o modelo ML complementa o score matemático:

**Modelos**:
- Logistic Regression (classificação)
- Random Forest (regressão)

**Features utilizadas** (22 features):
- IV atual e histórica
- Skew
- Range de preços (7d, 30d)
- Funding rate
- Volume
- Tempo até vencimento
- Características do box

**Output**: Score de 0-1 (probabilidade de sucesso)

Ver `docs/ML_SYSTEM.md` para detalhes.

## 🛡️ Regras Fixas de Segurança

**ESSAS REGRAS SALVAM SEU CAPITAL** - Validação obrigatória antes de qualquer operação.

### Regra 1: Eventos Econômicos

❌ **Bloqueado**: Operar nas 24h anteriores a eventos CPI/FED

**Motivo**: Eventos econômicos causam volatilidade extrema e podem quebrar a estratégia.

**Status**: Preparado (implementação manual de datas)

### Regra 2: CALL ITM

❌ **Bloqueado**: Vender CALL ITM (In-The-Money)

**Condição**: Se `callStrike < spotPrice`, bloqueia.

**Motivo**: CALL ITM tem risco ilimitado se preço subir.

**Implementação**: ✅ Validado automaticamente

### Regra 3: Distância PUT vs CALL

❌ **Bloqueado**: PUT mais distante que 1,5x da CALL

**Condição**: Se `putDistance > callDistance * 1.5`, bloqueia.

**Motivo**: Evita assimetria excessiva de risco.

**Implementação**: ✅ Validado automaticamente

### Regra 4: Perda Máxima

❌ **Bloqueado**: Custo > 1% do capital

**Limite**: 1% do capital = ~170 USDT (para capital de 17.000)

**Motivo**: Limita perda máxima teórica.

**Implementação**: ✅ Validado automaticamente

### Regra 5: Prêmio Mínimo

❌ **Bloqueado**: Prêmio < 100 USDT

**Motivo**: Garante que operação compensa taxas e riscos.

**Implementação**: ✅ Validado automaticamente

### Regra 6: Fechamento de Posição

✅ **Recomendado**: Fechar ao atingir 70-80% do prêmio

**Motivo**: Garante lucro antes do vencimento.

**Status**: Preparado (implementação quando execução for automática)

### Validação

Se **QUALQUER** regra falhar, a operação é **BLOQUEADA** imediatamente.

```typescript
const safetyCheck = validateSafetyRules(box, spotPrice);
if (!safetyCheck.passed) {
  return { approved: false, reason: safetyCheck.reason };
}
```

## 🔍 Fluxo de Decisão

```
1. Scanner encontra box
   ↓
2. Calcula estrutura do box (4 pernas)
   ↓
3. Calcula custo e lucro máximo
   ↓
4. Calcula score matemático
   ↓
5. Prediz score ML (se modelo treinado)
   ↓
6. Combina scores (weighted average)
   ↓
7. VALIDA REGRAS DE SEGURANÇA ⚠️
   ├─→ Se FALHAR: BLOQUEIA ❌
   └─→ Se PASSAR: Continua ✅
   ↓
8. Valida score mínimo (>= 70)
   ↓
9. Valida capital disponível
   ↓
10. Retorna decisão: APROVADO ou REJEITADO
```

## 📈 Features ML (Inputs do Modelo)

O modelo ML utiliza **22 features**:

### Features de IV

1. `ivCall` - IV atual CALL
2. `ivPut` - IV atual PUT
3. `ivSkew` - ivPut / ivCall
4. `ivCallHistorical` - Média IV CALL últimos 30 dias
5. `ivPutHistorical` - Média IV PUT últimos 30 dias

### Features de Preço

6. `spotPrice` - Preço spot atual
7. `priceRange7d` - Range 7 dias (high-low)/spot
8. `priceRange30d` - Range 30 dias (high-low)/spot

### Features de Mercado

9. `volume24h` - Volume 24h
10. `fundingRate` - Taxa de funding

### Features do Box

11. `expiryDays` - Dias até vencimento
12. `strikeLow` - Strike inferior (K1)
13. `strikeHigh` - Strike superior (K2)
14. `spreadWidth` - K2 - K1
15. `spreadWidthPct` - spreadWidth / spot
16. `cost` - Custo do box
17. `maxProfit` - Lucro máximo
18. `profitCostRatio` - maxProfit / cost
19. `annualizedReturn` - Retorno anualizado

### Features Derivadas

20. `strikeLowDistance` - (spot - K1) / spot
21. `strikeHighDistance` - (K2 - spot) / spot

## 🎓 Lógicas de Decisão

### Decisão de Entrada

Uma oportunidade é **APROVADA** se:

1. ✅ **Score >= 70** (configurável)
2. ✅ **Todas regras de segurança passam**
3. ✅ **Custo <= 25% do capital** (configurável)
4. ✅ **Prêmio >= 100 USDT**

### Decisão de Saída (Futuro)

Quando execução automática for implementada:

- ✅ Fechar ao atingir **70-80% do prêmio**
- ✅ Fechar próximo ao vencimento se não atingiu meta
- ✅ Stop loss se custo exceder limite

## 🔄 Melhoria Contínua (ML)

### Coleta Automática

- Dados coletados a cada scan
- Armazenados no banco SQLite
- Preparados para treinamento

### Treinamento

- **Trigger**: 50+ execuções com resultados
- **Processo**: Treina Logistic Regression e Random Forest
- **Validação**: 80/20 split
- **Seleção**: Escolhe modelo com melhor accuracy

### Predição

- Modelo prediz score (0-1)
- Normalizado para 0-100
- Combinado com score matemático
- Melhora com mais dados

## 📊 Métricas e KPIs

### Métricas do Box

- **Custo**: Quanto custa montar o box
- **Lucro Máximo**: Lucro garantido no vencimento
- **Retorno Anualizado**: (maxProfit / cost) * (365 / expiryDays) * 100
- **Score**: 0-100 (qualidade da oportunidade)

### Métricas de Performance (Futuro)

- **Win Rate**: % de operações lucrativas
- **Average Profit**: Lucro médio por operação
- **Sharpe Ratio**: Retorno ajustado ao risco
- **Max Drawdown**: Maior queda consecutiva

## 🎯 Estratégias Futuras

O sistema foi projetado para suportar múltiplas estratégias:

### Possíveis Adições

1. **Iron Condor**: Renda com lucro limitado
2. **Straddle/Strangle**: Volatilidade
3. **Butterfly**: Movimento limitado
4. **Calendar Spread**: Tempo

Cada estratégia teria:
- Cálculo próprio
- Score próprio
- Regras próprias
- Modelo ML próprio

Ver `docs/ADDING_STRATEGY.md` para guia.

## 🔐 Proteção de Capital

### Múltiplas Camadas

1. **Regras Fixas**: Validação obrigatória
2. **Score Mínimo**: Filtra oportunidades ruins
3. **Capital Limit**: Máximo por operação
4. **Confirmação Manual**: Não executa automaticamente
5. **Somente Leitura**: Não envia ordens

### Responsabilidade

⚠️ **IMPORTANTE**: O bot é uma ferramenta de análise. A decisão final é sempre sua. Use por sua conta e risco.

