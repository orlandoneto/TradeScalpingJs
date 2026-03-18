# 📖 Guia: Como Adicionar uma Nova Estratégia

Este guia explica passo a passo como adicionar uma nova estratégia ao sistema, mantendo o isolamento e a arquitetura escalável.

## 📋 Pré-requisitos

- Entender a interface `IStrategy` em `src/strategies/base/IStrategy.ts`
- Conhecer os tipos base em `src/types/market.ts`
- Entender o padrão Strategy Pattern

## 🎯 Passo a Passo

### 1. Criar Estrutura de Pastas

Crie uma nova pasta em `src/strategies/` com o nome da sua estratégia (ex: `ironCondor/`):

```
src/strategies/ironCondor/
 ├── types.ts
 ├── calculator.ts
 ├── scoreEngine.ts
 ├── scanner.ts
 ├── aiModel.ts (opcional)
 └── IronCondorStrategy.ts
```

### 2. Definir Tipos Específicos (`types.ts`)

Crie os tipos específicos da sua estratégia:

```typescript
/**
 * TIPOS ESPECÍFICOS DA ESTRATÉGIA IRON CONDOR
 */

import { OptionLeg } from "../../types/market";

export interface IronCondorStructure {
  pair: string;
  expiryDays: number;
  strikes: {
    putShort: number;
    putLong: number;
    callShort: number;
    callLong: number;
  };
  legs: OptionLeg[];
  cost: number;
  maxProfit: number;
  maxLoss: number;
  annualizedReturn: number;
}

export interface IronCondorResult {
  structure: IronCondorStructure;
  score: number;
  marketData?: any;
}
```

### 3. Implementar Calculator (`calculator.ts`)

Implemente a lógica de cálculo da sua estratégia:

```typescript
/**
 * CALCULADORA DE IRON CONDOR
 */

import { IronCondorStructure } from "./types";
import { MarketOptionData } from "../../types/market";

export function calculateIronCondor(
  pair: string,
  expiryDays: number,
  strikes: { putShort: number; putLong: number; callShort: number; callLong: number },
  marketData: MarketOptionData
): IronCondorStructure {
  // Sua lógica de cálculo aqui
  // ...

  return {
    pair,
    expiryDays,
    strikes,
    legs: [], // Array com as pernas
    cost: 0,  // Custo calculado
    maxProfit: 0,
    maxLoss: 0,
    annualizedReturn: 0,
  };
}
```

### 4. Implementar Score Engine (`scoreEngine.ts`)

Implemente o sistema de score para sua estratégia:

```typescript
/**
 * MOTOR DE SCORE PARA IRON CONDOR
 */

import { IronCondorStructure } from "./types";
import { MarketOptionData } from "../../types/market";

export function calculateIronCondorScore(
  structure: IronCondorStructure,
  marketData: MarketOptionData
): number {
  let score = 0;

  // Sua lógica de score aqui
  // Exemplo: score baseado em retorno, risco, etc.
  
  score += structure.annualizedReturn * 0.5;
  // Adicione mais fatores...

  return Math.max(0, Math.min(100, score));
}
```

### 5. Implementar Scanner (`scanner.ts`)

Implemente o scanner que encontra oportunidades:

```typescript
/**
 * SCANNER DE IRON CONDOR
 */

import { getMockOptionPrices } from "../../market/marketData.mock";
import { calculateIronCondor } from "./calculator";
import { calculateIronCondorScore } from "./scoreEngine";
import { IronCondorResult } from "./types";

export function scanIronCondor(
  pair: string,
  expiryDays: number
): IronCondorResult[] {
  const marketData = getMockOptionPrices(pair);
  const results: IronCondorResult[] = [];

  // Sua lógica de scanning aqui
  // Itera sobre combinações de strikes, calcula, avalia...

  return results;
}
```

### 6. Preparar Modelo de IA (`aiModel.ts`)

Prepare estrutura para modelo de IA (opcional):

```typescript
/**
 * MODELO DE IA PARA IRON CONDOR
 */

export function getIronCondorAIModel(): any {
  // TODO: Implementar modelo de IA
  return null;
}

export function predictWithAI(structure: any, marketData: any, model: any): number | null {
  if (!model) return null;
  // TODO: Implementar predição
  return null;
}
```

### 7. Criar Classe Principal (`IronCondorStrategy.ts`)

Crie a classe que implementa `IStrategy`:

```typescript
/**
 * ESTRATÉGIA IRON CONDOR
 */

import { IStrategy, StrategyResult, StrategyDecision } from "../base/IStrategy";
import { scanIronCondor } from "./scanner";
import { IronCondorStructure, IronCondorResult } from "./types";
import { CONFIG } from "../../config/env";
import { getIronCondorAIModel } from "./aiModel";

export class IronCondorStrategy implements IStrategy {
  readonly name = "ironCondor";
  readonly description = "Iron Condor - Estratégia de renda com lucro limitado e risco controlado";

  async scan(pair: string, expiryDays: number): Promise<StrategyResult<IronCondorStructure>[]> {
    const results = scanIronCondor(pair, expiryDays);
    
    return results.map((result: IronCondorResult) => ({
      structure: result.structure,
      score: result.score,
      metadata: {
        marketData: result.marketData,
      },
    }));
  }

  decide(result: StrategyResult<IronCondorStructure>): StrategyDecision | null {
    // Sua lógica de decisão aqui
    if (result.score < CONFIG.minScoreToTrade) {
      return null;
    }

    return {
      approved: false, // Confirmação manual
      reason: "Aguardando confirmação manual",
      suggestion: result,
      executionData: {
        // Dados para execução
      },
    };
  }

  getAIModel(): any {
    return getIronCondorAIModel();
  }
}
```

### 8. Registrar a Estratégia

Em `src/strategies/strategyRegistry.ts`, adicione:

```typescript
import { IronCondorStrategy } from "./ironCondor/IronCondorStrategy";

export function initializeStrategies(): void {
  // ... estratégias existentes ...
  
  const ironCondorStrategy = new IronCondorStrategy();
  strategiesRegistry.set(ironCondorStrategy.name, ironCondorStrategy);
}
```

### 9. Ativar a Estratégia

Em `src/config/env.ts`, adicione o nome da estratégia:

```typescript
export const CONFIG = {
  // ... outras configs ...
  activeStrategies: ["boxSpread", "ironCondor"], // Adicione aqui
};
```

### 10. Atualizar Display (Opcional)

Se necessário, atualize `src/index.ts` na função `displayOpportunity` para formatar sua estratégia:

```typescript
function displayOpportunity(...) {
  // ...
  
  if (strategyName === "ironCondor") {
    // Formatação específica para Iron Condor
    console.log(`Strikes: ${structure.strikes.putLong}-${structure.strikes.putShort} / ${structure.strikes.callShort}-${structure.strikes.callLong}`);
    // ...
  }
}
```

## ✅ Checklist

- [ ] Pasta criada em `src/strategies/[nome]/`
- [ ] `types.ts` com tipos específicos
- [ ] `calculator.ts` implementado
- [ ] `scoreEngine.ts` implementado
- [ ] `scanner.ts` implementado
- [ ] `aiModel.ts` preparado (opcional)
- [ ] Classe Strategy implementa `IStrategy`
- [ ] Registrada em `strategyRegistry.ts`
- [ ] Adicionada em `CONFIG.activeStrategies`
- [ ] Testada e funcionando

## 🎓 Dicas

1. **Isolamento**: Mantenha toda lógica da estratégia dentro de sua pasta
2. **Tipos**: Use tipos específicos para evitar confusão entre estratégias
3. **Comentários**: Documente bem o código (seguindo padrão existente)
4. **Testes**: Teste isoladamente antes de integrar
5. **Reutilização**: Use `src/types/market.ts` para tipos compartilhados
6. **Mock**: Use `getMockOptionPrices()` para testes antes de conectar Bybit real

## 📚 Exemplo Completo

Veja `src/strategies/boxSpread/` como referência completa de uma estratégia implementada.

