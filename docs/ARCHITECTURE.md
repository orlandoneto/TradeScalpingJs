# 🏗️ Arquitetura do Sistema

## Visão Geral

O sistema foi projetado para ser **escalável** e **modular**, permitindo adicionar novas estratégias sem modificar código existente.

## 📐 Padrões de Design Utilizados

### 1. Strategy Pattern
- Cada estratégia implementa a interface `IStrategy`
- Lógica de cada estratégia é isolada em sua própria classe
- Facilita adicionar/remover estratégias sem afetar outras

### 2. Registry Pattern
- Estratégias são registradas em um registry central
- Permite ativar/desativar estratégias via configuração
- Facilita iteração sobre todas as estratégias ativas

### 3. Separation of Concerns
- **Scanner**: Encontra oportunidades
- **Calculator**: Calcula estruturas
- **Score Engine**: Avalia qualidade
- **AI Model**: Modelo de IA (futuro)
- **Strategy**: Orquestra tudo e implementa IStrategy

## 📂 Estrutura de Diretórios

```
src/
 ├── config/
 │    └── env.ts                    # Configurações globais
 │
 ├── types/
 │    └── market.ts                 # Tipos compartilhados (OptionLeg, MarketOptionData)
 │
 ├── market/
 │    └── marketData.mock.ts        # Mock de dados (substituir por Bybit real)
 │
 ├── strategies/
 │    ├── base/
 │    │    └── IStrategy.ts         # Interface base que todas estratégias implementam
 │    │
 │    ├── strategyRegistry.ts       # Registro e gerenciamento de estratégias
 │    │
 │    └── boxSpread/                # Estratégia Box Spread (ISOLADA)
 │         ├── types.ts             # Tipos específicos (BoxSpreadStructure, BoxSpreadResult)
 │         ├── calculator.ts        # Lógica de cálculo do box
 │         ├── scoreEngine.ts       # Sistema de score matemático
 │         ├── scanner.ts           # Scanner de oportunidades
 │         ├── aiModel.ts           # Modelo de IA (estrutura preparada)
 │         └── BoxSpreadStrategy.ts # Classe principal (implementa IStrategy)
 │
 └── index.ts                       # Orquestrador principal
```

## 🔄 Fluxo de Execução

```
index.ts
    │
    ├──> initializeStrategies()
    │         │
    │         └──> Registra todas estratégias no registry
    │
    ├──> getActiveStrategies(CONFIG.activeStrategies)
    │         │
    │         └──> Retorna apenas estratégias ativas
    │
    └──> Para cada par + vencimento:
              │
              └──> Para cada estratégia ativa:
                        │
                        ├──> strategy.scan(pair, expiryDays)
                        │         │
                        │         ├──> scanner.ts: scanBoxSpread()
                        │         │         ├──> Busca dados de mercado
                        │         │         ├──> Itera sobre strikes
                        │         │         ├──> calculator.ts: calculateBoxSpread()
                        │         │         └──> scoreEngine.ts: calculateBoxScore()
                        │         │
                        │         └──> Retorna StrategyResult[]
                        │
                        └──> strategy.decide(result)
                                  │
                                  └──> Aplica filtros (score, capital, etc)
                                        Retorna StrategyDecision | null
```

## 🎯 Interface IStrategy

Todas as estratégias devem implementar:

```typescript
interface IStrategy {
  readonly name: string;              // Nome único
  readonly description: string;       // Descrição
  
  scan(pair, expiryDays): Promise<StrategyResult[]>;
  decide(result): StrategyDecision | null;
  getAIModel?(): any;                 // Opcional
}
```

## 🔌 Como Adicionar Nova Estratégia

1. Criar pasta `src/strategies/novaEstrategia/`
2. Implementar arquivos necessários (calculator, scanner, scoreEngine, etc)
3. Criar classe que implementa `IStrategy`
4. Registrar em `strategyRegistry.ts`
5. Adicionar em `CONFIG.activeStrategies`

**Ver `docs/ADDING_STRATEGY.md` para guia completo.**

## 🤖 Modelos de IA por Estratégia

Cada estratégia pode ter seu próprio modelo de IA:

- **Isolamento**: Modelo treinado especificamente para aquela estratégia
- **Flexibilidade**: Box Spread pode ter modelo diferente de Iron Condor
- **Preparado**: Estrutura já existe em `aiModel.ts` de cada estratégia
- **Integração Futura**: TensorFlow.js, ONNX, ou APIs de ML

## 📊 Tipos Compartilhados vs Específicos

### Tipos Compartilhados (`src/types/market.ts`)
- `OptionLeg`: Representa uma perna de opção (CALL/PUT, LONG/SHORT)
- `MarketOptionData`: Dados de mercado (spot, IV, strikes)

Usados por **todas** as estratégias.

### Tipos Específicos (`src/strategies/[estrategia]/types.ts`)
- `BoxSpreadStructure`: Estrutura específica do Box Spread
- Cada estratégia define seus próprios tipos

Isola estratégias e evita confusão.

## ✅ Vantagens desta Arquitetura

1. **Escalável**: Adicionar estratégia = criar pasta + registrar
2. **Isolada**: Cada estratégia é independente
3. **Testável**: Pode testar cada estratégia isoladamente
4. **Manutenível**: Mudanças em uma estratégia não afetam outras
5. **Flexível**: Cada estratégia pode ter seu próprio modelo de IA
6. **Documentada**: Todo código está extensivamente comentado

## 🚀 Próximos Passos Arquiteturais

1. **Integração Bybit**: Substituir mock por REST/WebSocket real
2. **Modelos de IA**: Implementar modelos específicos por estratégia
3. **Backtesting**: Adicionar módulo de backtesting
4. **Execução**: Módulo de execução real (mockado por enquanto)
5. **Dashboard**: Interface visual para monitoramento

