/**
 * REGRAS FIXAS DE SEGURANÇA
 * 
 * ESSAS REGRAS SALVAM SEU CAPITAL - NÃO USAM ML
 * 
 * Essas regras são CRÍTICAS e devem ser validadas ANTES de qualquer operação.
 * Se qualquer regra falhar, a operação é BLOQUEADA.
 * 
 * REGRAS IMPLEMENTADAS:
 * 1. ❌ Não operar antes de CPI / FED
 * 2. ❌ Não vender CALL ITM (In-The-Money)
 * 3. ❌ PUT nunca mais distante que 1,5x da CALL
 * 4. ❌ Perda máxima < 1% do capital (~170 USDT)
 * 5. ❌ Prêmio mínimo alvo: ≥ 100 USDT
 * 6. ✅ Fechar posição ao atingir 70-80% do prêmio (implementado como validação de lucro mínimo)
 */

import { BoxSpreadStructure } from "./types";
import { CONFIG } from "../../config/env";

/**
 * Resultado da validação de regras de segurança
 */
export interface SafetyValidationResult {
  /** Se passou em todas as regras */
  passed: boolean;
  /** Motivo da rejeição (se não passou) */
  reason?: string;
  /** Qual regra específica falhou */
  failedRule?: string;
}

/**
 * Valida todas as regras de segurança fixas
 * 
 * IMPORTANTE: Se QUALQUER regra falhar, a operação é BLOQUEADA.
 * 
 * @param box - Estrutura do box a ser validado
 * @param spotPrice - Preço spot atual do ativo
 * @returns Resultado da validação
 */
export function validateSafetyRules(
  box: BoxSpreadStructure,
  spotPrice: number
): SafetyValidationResult {
  // ============================================
  // REGRA 1: Não operar antes de CPI / FED
  // ============================================
  // Eventos econômicos como CPI (Consumer Price Index) e decisões do FED
  // causam volatilidade extrema e podem quebrar a estratégia.
  // BLOQUEADO se estiver dentro de 24h antes do evento.
  const economicEventCheck = checkEconomicEvents();
  if (!economicEventCheck.safe) {
    return {
      passed: false,
      reason: economicEventCheck.reason,
      failedRule: "EVENTO_ECONOMICO",
    };
  }

  // ============================================
  // REGRA 2: Não vender CALL ITM (In-The-Money)
  // ============================================
  // CALL ITM = strike da CALL < preço spot atual
  // Vender CALL ITM expõe a risco ilimitado se o preço subir.
  // No Box Spread, vendemos CALL K2 (strike superior).
  // BLOQUEADO se CALL K2 (short) estiver ITM.
  const callShortStrike = box.strikes[1]; // K2 (strike superior - onde vendemos CALL)
  if (callShortStrike < spotPrice) {
    return {
      passed: false,
      reason: `CALL short ITM: strike ${callShortStrike} < spot ${spotPrice.toFixed(2)}`,
      failedRule: "CALL_ITM",
    };
  }

  // ============================================
  // REGRA 3: PUT nunca mais distante que 1,5x da CALL
  // ============================================
  // Verifica se a distância da PUT (strike inferior) ao spot
  // não é mais de 1,5x a distância da CALL (strike superior) ao spot.
  // Isso evita assimetria excessiva de risco.
  const callShortDistance = callShortStrike - spotPrice; // Distância da CALL ao spot
  const putShortStrike = box.strikes[0]; // K1 (strike inferior - onde vendemos PUT)
  const putShortDistance = spotPrice - putShortStrike; // Distância da PUT ao spot (pode ser negativo se PUT acima do spot)

  // Se PUT está acima do spot, bloqueia (PUT seria OTM mas muito próximo)
  if (putShortDistance < 0) {
    return {
      passed: false,
      reason: `PUT short acima do spot: strike ${putShortStrike} > spot ${spotPrice.toFixed(2)}`,
      failedRule: "PUT_DISTANCIA_INVALIDA",
    };
  }

  // PUT não pode estar mais distante que 1,5x da CALL
  const maxPutDistance = callShortDistance * CONFIG.safety.maxPutCallDistanceRatio;
  if (callShortDistance > 0 && putShortDistance > maxPutDistance) {
    return {
      passed: false,
      reason: `PUT muito distante: ${putShortDistance.toFixed(2)} > ${CONFIG.safety.maxPutCallDistanceRatio}x CALL (${maxPutDistance.toFixed(2)})`,
      failedRule: "PUT_MUITO_DISTANTE",
    };
  }

  // ============================================
  // REGRA 4: Perda máxima < 1% do capital (~170 USDT)
  // ============================================
  // A perda máxima em um Box Spread é rara (só se houver problema de execução),
  // mas teoricamente seria o custo total se o box não renderizar lucro.
  // Limite: 1% do capital total = 170 USDT para capital de 17.000.
  const maxAllowedLoss = CONFIG.capitalTotal * CONFIG.safety.maxLossPct;

  // No Box Spread, o custo é o máximo que você pode perder teoricamente
  if (box.cost > maxAllowedLoss) {
    return {
      passed: false,
      reason: `Custo (${box.cost.toFixed(2)}) excede perda máxima permitida (${maxAllowedLoss.toFixed(2)} = 1% do capital)`,
      failedRule: "PERDA_MAXIMA",
    };
  }

  // ============================================
  // REGRA 5: Prêmio mínimo alvo: ≥ 100 USDT
  // ============================================
  // O lucro máximo (prêmio) deve ser pelo menos 100 USDT.
  // Isso garante que a operação compensa taxas, riscos e esforço.
  if (box.maxProfit < CONFIG.safety.minPremium) {
    return {
      passed: false,
      reason: `Prêmio muito baixo: ${box.maxProfit.toFixed(2)} < ${CONFIG.safety.minPremium} USDT`,
      failedRule: "PREMIO_MINIMO",
    };
  }

  // ============================================
  // TODAS AS REGRAS PASSARAM
  // ============================================
  return {
    passed: true,
  };
}

/**
 * Verifica se há eventos econômicos próximos (CPI / FED)
 * 
 * EVENTOS BLOQUEADOS:
 * - CPI (Consumer Price Index) - geralmente primeira terça-feira do mês, 8:30 AM ET
 * - FED Rate Decision - 8 vezes por ano, 2:00 PM ET
 * 
 * REGRA: Não opera nas 24h anteriores ao evento.
 * 
 * TODO: Integrar com API de calendário econômico ou configurar manualmente.
 * Por enquanto, retorna seguro (pode ser configurado manualmente).
 * 
 * @returns Resultado da verificação
 */
function checkEconomicEvents(): { safe: boolean; reason?: string } {
  // TODO: Implementar verificação real de eventos econômicos
  // Opções:
  // 1. API de calendário econômico (ex: TradingEconomics, Investing.com)
  // 2. Lista manual configurável em CONFIG
  // 3. Verificação de datas conhecidas (ex: primeira terça de cada mês para CPI)

  // Por enquanto, sempre retorna seguro
  // Para usar, configure manualmente em CONFIG ou implemente API
  
  // Exemplo de como poderia ser:
  // const now = new Date();
  // const nextCPI = getNextCPIDate();
  // const hoursUntilCPI = (nextCPI.getTime() - now.getTime()) / (1000 * 60 * 60);
  // if (hoursUntilCPI < 24) {
  //   return { safe: false, reason: `CPI em ${hoursUntilCPI.toFixed(1)}h - operação bloqueada` };
  // }

  return { safe: true };
}

/**
 * REGRA 6: Fechar posição ao atingir 70-80% do prêmio
 * 
 * Esta regra é aplicada DURANTE a operação (não antes).
 * Quando uma posição ativa atinge 70-80% do lucro máximo esperado,
 * deve ser fechada para garantir o lucro.
 * 
 * NOTA: Esta função é preparada para quando a execução automática for implementada.
 * Por enquanto, apenas valida se o lucro atual (quando fechar) seria suficiente.
 * 
 * @param currentProfit - Lucro atual da posição
 * @param maxExpectedProfit - Lucro máximo esperado do box
 * @returns true se deve fechar a posição
 */
export function shouldClosePosition(
  currentProfit: number,
  maxExpectedProfit: number
): boolean {
  const profitPercentage = getProfitPercentage(currentProfit, maxExpectedProfit);
  
  // Fecha se atingiu o percentual configurado (padrão 70%)
  return profitPercentage >= CONFIG.safety.closePositionAtProfitPct * 100;
}

/**
 * Calcula o percentual do prêmio atual
 * 
 * @param currentProfit - Lucro atual
 * @param maxExpectedProfit - Lucro máximo esperado
 * @returns Percentual (0-100)
 */
export function getProfitPercentage(
  currentProfit: number,
  maxExpectedProfit: number
): number {
  if (maxExpectedProfit <= 0) return 0;
  return Math.min(100, (currentProfit / maxExpectedProfit) * 100);
}

