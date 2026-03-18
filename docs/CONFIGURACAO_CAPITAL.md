# 💰 Configuração de Capital

Guia completo sobre configuração de capital e limites por operação.

## 📊 Configuração Padrão (Conservadora)

### Single Box Mode (Padrão)

- **Modo**: Single Box (uma operação por vez)
- **Capital por box**: 1% do capital total
- **Múltiplas posições**: Desabilitado

**Configuração padrão**:
```typescript
maxCapitalPerBoxPct: 0.01  // 1% do capital
allowMultiplePositions: false  // Single box
```

### Exemplo com Capital de 17.000 USDT

- Capital total: 17.000 USDT
- Máximo por box: 1% = 170 USDT
- Apenas 1 posição aberta por vez

## ⚙️ Como Configurar

### Opção 1: Variáveis de Ambiente (Recomendado)

No arquivo `.env.production`:

```env
# Percentual de capital por box (0.01 = 1%, 0.25 = 25%)
MAX_CAPITAL_PER_BOX_PCT=0.01

# Permitir múltiplas posições simultâneas (true/false)
ALLOW_MULTIPLE_POSITIONS=false
```

### Opção 2: Código

Edite `src/config/env.ts`:

```typescript
export const CONFIG = {
  capitalTotal: 17000,
  
  // Percentual por box (0.01 = 1%, 0.25 = 25%)
  maxCapitalPerBoxPct: 0.01,  // Padrão: 1% (conservador)
  
  // Single box (false) ou múltiplas posições (true)
  allowMultiplePositions: false,  // Padrão: single box
};
```

## 🎯 Modos de Operação

### Modo 1: Single Box (Padrão) - Recomendado para Começar

**Características**:
- ✅ Uma operação por vez
- ✅ Capital pequeno (1% padrão)
- ✅ Menor risco
- ✅ Ideal para ganhar confiança

**Configuração**:
```env
MAX_CAPITAL_PER_BOX_PCT=0.01
ALLOW_MULTIPLE_POSITIONS=false
```

**Comportamento**:
- Abre apenas 1 box por vez
- Deve fechar posição atual antes de abrir nova
- Máximo 1% do capital por operação

### Modo 2: Múltiplas Posições (Avançado)

**Características**:
- ⚠️ Permite várias posições simultâneas
- ⚠️ Pode usar até 100% do capital (com múltiplos boxes)
- ⚠️ Maior risco
- ⚠️ Ideal apenas quando tiver confiança

**Configuração**:
```env
MAX_CAPITAL_PER_BOX_PCT=0.25
ALLOW_MULTIPLE_POSITIONS=true
```

**Comportamento**:
- Pode abrir múltiplos boxes simultaneamente
- Cada box pode usar até 25% do capital
- Total pode somar até 100% do capital

## 📈 Progression Recomendada

### Fase 1: Iniciante (Padrão)

```env
MAX_CAPITAL_PER_BOX_PCT=0.01  # 1% do capital
ALLOW_MULTIPLE_POSITIONS=false  # Single box
```

**Capital de 17.000 USDT**:
- Máximo por operação: 170 USDT (1%)
- Apenas 1 posição por vez

### Fase 2: Intermediário

Após ganhar confiança com várias operações bem-sucedidas:

```env
MAX_CAPITAL_PER_BOX_PCT=0.05  # 5% do capital
ALLOW_MULTIPLE_POSITIONS=false  # Ainda single box
```

**Capital de 17.000 USDT**:
- Máximo por operação: 850 USDT (5%)
- Ainda apenas 1 posição por vez

### Fase 3: Avançado

Quando tiver muita confiança e experiência:

```env
MAX_CAPITAL_PER_BOX_PCT=0.25  # 25% do capital
ALLOW_MULTIPLE_POSITIONS=true  # Múltiplas posições
```

**Capital de 17.000 USDT**:
- Máximo por operação: 4.250 USDT (25%)
- Pode ter múltiplas posições simultâneas

## 🔒 Validações

### Single Box Mode

O bot verifica:
1. ✅ Se já existe posição aberta → **BLOQUEIA** nova operação
2. ✅ Se custo excede 1% (ou % configurado) → **BLOQUEIA**
3. ✅ Se capital disponível insuficiente → **BLOQUEIA**

### Múltiplas Posições Mode

O bot verifica:
1. ✅ Se custo excede % configurado por box → **BLOQUEIA**
2. ✅ Se capital disponível insuficiente → **BLOQUEIA**
3. ✅ Total pode somar até 100% do capital

## 📝 Exemplos Práticos

### Exemplo 1: Single Box com 1%

**Configuração**:
```env
MAX_CAPITAL_PER_BOX_PCT=0.01
ALLOW_MULTIPLE_POSITIONS=false
```

**Cenário**:
- Capital total: 17.000 USDT
- Box encontrado custa: 150 USDT

**Resultado**: ✅ **APROVADO**
- 150 USDT < 170 USDT (1% de 17.000)
- Nenhuma posição aberta
- Executa normalmente

**Próxima operação**: ❌ **BLOQUEADA** até fechar a primeira

### Exemplo 2: Tentando abrir segunda posição (Single Box)

**Configuração**:
```env
ALLOW_MULTIPLE_POSITIONS=false
```

**Cenário**:
- Posição 1 já aberta (150 USDT)
- Tentando abrir posição 2 (200 USDT)

**Resultado**: ❌ **BLOQUEADO**
- Motivo: "Single box mode: Já existe 1 posição aberta"

### Exemplo 3: Múltiplas Posições com 25%

**Configuração**:
```env
MAX_CAPITAL_PER_BOX_PCT=0.25
ALLOW_MULTIPLE_POSITIONS=true
```

**Cenário**:
- Capital total: 17.000 USDT
- Box 1: 4.000 USDT (23.5%)
- Box 2: 3.500 USDT (20.6%)
- Tentando Box 3: 4.250 USDT (25%)

**Resultado**: ✅ **APROVADO** (se houver capital)
- Cada box < 4.250 USDT (25%)
- Total: 11.750 USDT (69.1% do capital)
- Capital disponível: 5.250 USDT
- Box 3 cabe no disponível

## ⚠️ Recomendações

### Para Iniciantes

1. ✅ **Comece com 1%** (`MAX_CAPITAL_PER_BOX_PCT=0.01`)
2. ✅ **Single box mode** (`ALLOW_MULTIPLE_POSITIONS=false`)
3. ✅ **Teste em modo test** primeiro
4. ✅ **Ganhe experiência** antes de aumentar

### Para Avançados

1. ⚠️ **Aumente gradualmente** (1% → 5% → 10% → 25%)
2. ⚠️ **Só habilite múltiplas posições** quando tiver confiança
3. ⚠️ **Monitore capital total** usado
4. ⚠️ **Tenha capital reserva** para oportunidades

## 🔄 Mudando de Modo

### De Single Box para Múltiplas Posições

1. Feche todas as posições abertas
2. Edite `.env.production`:
   ```env
   ALLOW_MULTIPLE_POSITIONS=true
   MAX_CAPITAL_PER_BOX_PCT=0.25
   ```
3. Reinicie o bot

### De 1% para 25%

1. Feche todas as posições abertas
2. Edite `.env.production`:
   ```env
   MAX_CAPITAL_PER_BOX_PCT=0.25
   ```
3. Reinicie o bot

## 📊 Resumo de Configurações

| Modo | MAX_CAPITAL_PER_BOX_PCT | ALLOW_MULTIPLE_POSITIONS | Risco | Recomendado para |
|------|-------------------------|--------------------------|-------|------------------|
| Conservador (Padrão) | 0.01 (1%) | false | ✅ Baixo | Iniciantes |
| Intermediário | 0.05 (5%) | false | ⚠️ Médio | Com experiência |
| Avançado | 0.25 (25%) | true | ⚠️ Alto | Experientes |

