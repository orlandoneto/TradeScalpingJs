/**
 * MOTOR DE SCORE PARA BOX SPREAD
 * 
 * Calcula um score combinado: matemático + ML (se disponível).
 * 
 * SCORE MATEMÁTICO considera:
 * 1. Retorno anualizado (peso alto)
 * 2. Skew de volatilidade (favorável se PUT > CALL)
 * 3. Custo em relação ao spread (penaliza custos altos)
 * 4. Lucro absoluto (penaliza lucros muito baixos)
 * 
 * SCORE ML complementa com padrões aprendidos de dados históricos.
 */

import { BoxSpreadStructure } from "./types";
import { MarketOptionData } from "../../types/market";
import { CONFIG } from "../../config/env";
import { predictWithAI } from "./aiModel";

/**
 * Calcula o score matemático de um Box Spread
 * 
 * @param box - Estrutura do box calculado
 * @param marketData - Dados de mercado (spot, IV, etc)
 * @returns Score de 0 a 100 (apenas matemático)
 */
export function calculateMathematicalScore(
  box: BoxSpreadStructure,
  marketData: MarketOptionData
): number {
  let score = 0;

  // ============================================
  // FATOR 1: RETORNO ANUALIZADO (PESO ALTO)
  // ============================================
  // Retornos anualizados muito altos são bons, mas capamos em 50% para evitar
  // distorções com valores extremos. Multiplicamos por 1.2 para dar peso extra.
  // Exemplo: 30% anualizado = 36 pontos; 50%+ anualizado = 60 pontos
  score += Math.min(box.annualizedReturn, 50) * 1.2;

  // ============================================
  // FATOR 2: SKEW DE VOLATILIDADE
  // ============================================
  // Se a volatilidade implícita das PUTs é maior que das CALLs (skew positivo),
  // isso é favorável porque as PUTs que vendemos (short) estão mais caras,
  // aumentando nosso crédito e reduzindo o custo do box.
  // Bonus: +10 pontos se ivPut > ivCall
  if (marketData.ivPut > marketData.ivCall) {
    score += 10;
  }

  // ============================================
  // FATOR 3: PENALIZAÇÃO POR CUSTO ALTO
  // ============================================
  // Se o custo do box está muito próximo do spread máximo (K2 - K1),
  // significa que o lucro é muito pequeno. Penalizamos isso.
  // Exemplo: Se spread = 1000 e custo = 960, o lucro é só 40 (muito baixo)
  const spreadWidth = box.strikes[1] - box.strikes[0];
  const costRatio = box.cost / spreadWidth;
  
  // Se o custo for maior que 95% do spread, penaliza fortemente
  if (costRatio > 0.95) {
    score -= 20;
  }

  // ============================================
  // FATOR 4: PENALIZAÇÃO POR LUCRO ABSOLUTO BAIXO
  // ============================================
  // Mesmo com bom retorno anualizado, lucros absolutos muito baixos
  // podem não compensar as taxas e o risco operacional.
  // Penalizamos lucros menores que 30 (ajustar conforme necessário)
  if (box.maxProfit < 30) {
    score -= 15;
  }

  // ============================================
  // NORMALIZAÇÃO FINAL
  // ============================================
  // Garante que o score fique sempre entre 0 e 100
  return Math.max(0, Math.min(100, score));
}

/**
 * Calcula score combinado: matemático + ML (se disponível)
 * 
 * @param box - Estrutura do box calculado
 * @param marketData - Dados de mercado (spot, IV, etc)
 * @returns Score combinado de 0 a 100
 * 
 * @example
 * const score = await calculateBoxScore(box, marketData);
 * if (score >= 70) {
 *   console.log("Oportunidade de alta qualidade!");
 * }
 */
export async function calculateBoxScore(
  box: BoxSpreadStructure,
  marketData: MarketOptionData
): Promise<number> {
  // Calcula score matemático (sempre disponível)
  const mathScore = calculateMathematicalScore(box, marketData);

  // Se ML está desabilitado, retorna apenas score matemático
  if (!CONFIG.ml.enabled) {
    return mathScore;
  }

  // Tenta obter score ML
  const mlScore = await predictWithAI(box, marketData);

  // Se ML não disponível (modelo não treinado ainda), usa apenas matemático
  if (mlScore === null) {
    return mathScore;
  }

  // Combina scores: weighted average
  // mlWeight = 0.5 significa 50% ML + 50% matemático
  const combinedScore =
    mathScore * (1 - CONFIG.ml.mlWeight) + mlScore * CONFIG.ml.mlWeight;

  return Math.max(0, Math.min(100, combinedScore));
}

