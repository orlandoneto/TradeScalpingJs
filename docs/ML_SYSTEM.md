# 🤖 Sistema de Machine Learning

Sistema completo de ML para predição de qualidade de boxes usando modelos clássicos (sem deep learning pesado).

## 📊 Arquitetura

```
src/ml/
 ├── database.ts          # SQLite para dados históricos
 ├── featureExtractor.ts  # Extração de features
 ├── dataCollector.ts     # Coleta e armazenamento de dados
 ├── models.ts            # Modelos ML (Logistic Regression, Random Forest)
 ├── modelTrainer.ts      # Treinamento de modelos
 └── types.d.ts           # Declarações de tipos
```

## 🎯 Features (Inputs do Modelo)

O modelo utiliza as seguintes features:

1. **IV atual**: `ivCall`, `ivPut`
2. **IV histórica**: Média dos últimos 30 dias
3. **Skew**: `ivPut / ivCall`
4. **Range dos últimos dias**: 7d e 30d (high - low) / spot
5. **Funding rate**: Taxa de funding atual
6. **Volume**: Volume 24h
7. **Tempo até vencimento**: `expiryDays`
8. **Características do box**: Strikes, spread, custo, lucro, etc

**Total: 22 features**

## 📤 Outputs do Modelo

1. **Score de entrada (0-1)**: Probabilidade de sucesso da operação
2. **Melhor prazo**: (Futuro - pode ser adicionado como output adicional)
3. **Agressividade da PUT**: (Futuro - pode ser adicionado como output adicional)

Por enquanto, o modelo retorna apenas o score.

## 🧠 Modelos Implementados

### 1. Logistic Regression
- **Tipo**: Classificação binária (bom/ruim)
- **Uso**: Predição de probabilidade de sucesso
- **Vantagens**: Simples, rápido, interpretável
- **Biblioteca**: `ml-logistic-regression`

### 2. Random Forest
- **Tipo**: Regressão/Classificação
- **Uso**: Predição de score contínuo
- **Vantagens**: Robustez, lida bem com não-linearidades
- **Biblioteca**: `ml-random-forest`

## 🔄 Fluxo de Dados

```
1. Scanner encontra box
   ↓
2. Extrai features (IV, skew, range, etc)
   ↓
3. Armazena dados de mercado no DB
   ↓
4. Calcula score matemático
   ↓
5. Prediz score ML (se modelo treinado)
   ↓
6. Combina scores: (1 - mlWeight) * mathScore + mlWeight * mlScore
   ↓
7. Retorna score final
```

## 💾 Armazenamento de Dados

### SQLite Database (`data/ml_data.db`)

**Tabelas:**
- `market_data`: Dados históricos de mercado
- `box_executions`: Execuções de boxes com resultados
- `ml_predictions`: Predições feitas pelos modelos

### Coleta Automática

- Dados de mercado são coletados automaticamente a cada scan
- Execuções são armazenadas quando boxes são executados
- Modelo é treinado quando há dados suficientes

## 🎓 Treinamento do Modelo

### Pré-requisitos

- **Mínimo**: 50 execuções com resultados
- **Ideal**: 100+ execuções

### Como Treinar

```typescript
import { trainAllModels } from "./ml/modelTrainer";

// Treina todos os modelos e retorna o melhor
const model = trainAllModels();
```

### Processo de Treinamento

1. Carrega execuções históricas do banco
2. Extrai features e cria labels (1 = sucesso, 0 = fracasso)
3. Divide em treino (80%) e validação (20%)
4. Treina Logistic Regression e Random Forest
5. Avalia accuracy em validação
6. Retorna melhor modelo

## ⚙️ Configuração

No arquivo `.env`:

```env
# Habilitar/desabilitar ML
ML_ENABLED=true

# Peso do score ML (0.0 = só matemático, 1.0 = só ML)
ML_WEIGHT=0.5

# Número mínimo de execuções para treinar
ML_MIN_TRAINING_EXECUTIONS=50

# Retreinar a cada N execuções
ML_RETRAIN_INTERVAL=100
```

## 🔧 Uso no Sistema

O ML é integrado automaticamente no sistema de score:

```typescript
// Em scoreEngine.ts
const score = await calculateBoxScore(box, marketData);
// Score já inclui ML se disponível e habilitado
```

Se o modelo não estiver treinado, usa apenas score matemático.

## 📈 Melhorias Futuras

1. **Outputs adicionais**:
   - Melhor prazo (7, 15, 30 dias)
   - Agressividade da PUT (strike recomendado)

2. **Mais modelos**:
   - XGBoost (via JS wrapper)
   - Gradient Boosting

3. **Feature engineering**:
   - Mais features derivadas
   - Seleção de features automática

4. **Validação avançada**:
   - Cross-validation
   - Métricas além de accuracy (precision, recall, F1)

5. **Serialização de modelos**:
   - Salvar/carregar modelos treinados
   - Versionamento de modelos

## ⚠️ Limitações Atuais

1. **Modelos não serializáveis**: Precisam ser retreinados a cada execução
2. **Funding rate**: Placeholder (0) - precisa integrar com Bybit
3. **Volume**: Placeholder (0) - precisa integrar com Bybit
4. **Dados históricos limitados**: Requer execuções reais para treinar bem

## 📚 Bibliotecas Utilizadas

- `ml-logistic-regression`: Logistic Regression
- `ml-random-forest`: Random Forest
- `better-sqlite3`: Banco de dados SQLite
- `ml-matrix`: Operações matriciais (dependência)

