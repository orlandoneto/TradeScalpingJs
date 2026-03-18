# 🚀 Execução de Ordens e Auto-Roll

Guia completo sobre execução automática de ordens e sistema de auto-roll.

## 📋 Funcionalidades

✅ **Execução de Ordens Reais**: Envia ordens para a Bybit  
✅ **Gerenciamento de Posições**: Rastreia todas as posições abertas  
✅ **Auto-Roll**: Renova automaticamente posições próximas do vencimento  

## ⚙️ Configuração

### Variáveis de Ambiente

Adicione ao seu `.env.production`:

```env
# ============================================
# EXECUÇÃO DE ORDENS
# ============================================

# Habilitar execução automática (true) ou apenas scan (false)
AUTO_EXECUTE=false

# Requer confirmação antes de executar (mesmo com AUTO_EXECUTE=true)
REQUIRE_CONFIRMATION=true

# Tipo de ordem: "market" (imediato) ou "limit" (preço específico)
ORDER_TYPE=market

# ============================================
# AUTO-ROLL
# ============================================

# Habilitar auto-roll
AUTOROLL_ENABLED=false

# Horas antes do vencimento para fazer roll
AUTOROLL_HOURS_BEFORE=24

# Vencimento alvo para nova posição (em dias, deixe vazio para mesmo que original)
AUTOROLL_TARGET_EXPIRY=

# Manter mesmos strikes ao fazer roll (true/false)
AUTOROLL_KEEP_STRIKES=true
```

### Configuração de Código

Em `src/config/env.ts` você pode ajustar:

```typescript
export const EXECUTION_CONFIG = {
  autoExecute: false,           // Execução automática
  requireConfirmation: true,    // Requer confirmação
  orderType: "market",          // "market" ou "limit"
};

export const AUTOROLL_CONFIG = {
  enabled: false,               // Auto-roll habilitado
  hoursBeforeExpiry: 24,        // Horas antes do vencimento
  targetExpiryDays: undefined,  // Vencimento alvo (undefined = mesmo)
  keepSameStrikes: true,        // Manter mesmos strikes
};
```

## 🔐 Segurança

### Modo TEST vs PRODUCTION

- **TEST**: Execução desabilitada automaticamente
- **PRODUCTION**: Requer API keys com permissões de trading

### Validações Antes de Executar

1. ✅ Capital disponível
2. ✅ Regras de segurança (todas devem passar)
3. ✅ Score mínimo
4. ✅ Confirmação (se `REQUIRE_CONFIRMATION=true`)

## 🎮 Como Usar

### 1. Execução Manual (Recomendado para começar)

```env
AUTO_EXECUTE=false
REQUIRE_CONFIRMATION=true
```

O bot vai:
- Escanear oportunidades
- Mostrar resultados aprovados
- Aguardar confirmação manual
- Você executa manualmente via código ou interface

### 2. Execução Automática

```env
AUTO_EXECUTE=true
REQUIRE_CONFIRMATION=false  # Cuidado!
```

O bot vai:
- Executar automaticamente todas as oportunidades aprovadas
- Criar posições automaticamente
- Iniciar auto-roll (se habilitado)

**⚠️ CUIDADO**: Use apenas após testes extensivos!

### 3. Auto-Roll

```env
AUTOROLL_ENABLED=true
AUTOROLL_HOURS_BEFORE=24
```

O bot vai:
- Verificar posições a cada hora
- Fechar posições próximas do vencimento
- Abrir novas posições automaticamente
- Manter o mesmo par e strikes (ou buscar novos)

## 📊 Fluxo de Execução

```
1. Scanner encontra oportunidade
   ↓
2. Estratégia valida (score, regras)
   ↓
3. ExecutionManager recebe decisão aprovada
   ↓
4. Valida capital disponível
   ↓
5. (Se REQUIRE_CONFIRMATION) Aguarda confirmação
   ↓
6. BybitExecutionService executa 4 ordens simultâneas
   ↓
7. PositionManager registra nova posição
   ↓
8. AutoRollService monitora posições
   ↓
9. (Quando próximo do vencimento) Faz roll automático
```

## 🔄 Auto-Roll Detalhado

### Como Funciona

1. **Verificação Periódica**: A cada 1 hora
2. **Identificação**: Posições com menos de X horas até vencimento
3. **Fechamento**: Fecha posição antiga (ordens inversas)
4. **Abertura**: Abre nova posição com mesmo par/strikes
5. **Rastreamento**: Marca posição antiga como "rolled"

### Configuração Recomendada

```env
AUTOROLL_ENABLED=true
AUTOROLL_HOURS_BEFORE=24        # 24h antes do vencimento
AUTOROLL_TARGET_EXPIRY=30       # Nova posição com 30 dias
AUTOROLL_KEEP_STRIKES=true      # Manter mesmos strikes
```

### Quando Usar Auto-Roll

✅ **Use quando**:
- Quer manter posições continuamente
- Não quer monitorar manualmente
- Tem capital suficiente para múltiplas posições

❌ **Não use quando**:
- Está testando
- Quer controle total manual
- Capital limitado

## 📝 Exemplo de Uso

### Configuração Segura (Recomendada)

```env
# Execução: Manual
AUTO_EXECUTE=false
REQUIRE_CONFIRMATION=true

# Auto-roll: Desabilitado
AUTOROLL_ENABLED=false
```

### Configuração Automática Completa

```env
# Execução: Automática
AUTO_EXECUTE=true
REQUIRE_CONFIRMATION=false

# Auto-roll: Habilitado
AUTOROLL_ENABLED=true
AUTOROLL_HOURS_BEFORE=24
AUTOROLL_TARGET_EXPIRY=30
AUTOROLL_KEEP_STRIKES=true
```

## 🐛 Troubleshooting

### Erro: "API Key e Secret são obrigatórios"

**Causa**: Execução requer API keys  
**Solução**: Configure `BYBIT_API_KEY` e `BYBIT_API_SECRET` no `.env.production`

### Erro: "Capital insuficiente"

**Causa**: Não há capital suficiente para nova posição  
**Solução**: Feche posições antigas ou aumente `capitalTotal` em `src/config/env.ts`

### Erro: "Execução desabilitada em modo test"

**Causa**: Modo test não executa ordens reais  
**Solução**: Use `ENVIRONMENT=production` para executar ordens

### Auto-roll não funciona

**Causa**: Não habilitado ou posições não próximas do vencimento  
**Solução**: Verifique `AUTOROLL_ENABLED=true` e aguarde posições próximas do vencimento

## ⚠️ Avisos Importantes

1. **Teste Primeiro**: Sempre teste em modo test antes de produção
2. **API Keys**: Use apenas com permissões mínimas necessárias
3. **Capital**: Nunca use todo o capital (configure limites)
4. **Monitoramento**: Monitore posições regularmente
5. **Auto-Roll**: Pode criar múltiplas posições rapidamente

## 📚 Arquitetura

### Módulos Principais

- **BybitExecutionService**: Executa ordens na Bybit
- **PositionManager**: Gerencia posições abertas
- **AutoRollService**: Renova posições automaticamente
- **ExecutionManager**: Coordena tudo

### Estrutura de Arquivos

```
src/execution/
├── bybit/
│   └── BybitExecutionService.ts  # Execução de ordens
├── PositionManager.ts             # Gerenciamento de posições
├── AutoRollService.ts             # Auto-roll
└── ExecutionManager.ts            # Coordenação
```

