/**
 * SCANNER DE BOX SPREAD
 * 
 * Responsável por escanear o mercado e encontrar todas as oportunidades
 * de Box Spread disponíveis para um par e vencimento específicos.
 * 
 * FUNCIONAMENTO:
 * 1. Busca dados de mercado (preços de opções)
 * 2. Para cada par de strikes consecutivos, monta um box
 * 3. Calcula o box completo
 * 4. Calcula o score matemático
 * 5. Retorna todas as oportunidades encontradas
 * 
 * FUTURO: Pode usar filtros mais sofisticados ou modelos de IA para
 * pré-selecionar os melhores strikes antes de calcular.
 */

import { getMarketData } from "../../market/marketDataProvider";
import { calculateBoxSpread } from "./calculator";
import { calculateBoxScore } from "./scoreEngine";
import { BoxSpreadResult } from "./types";
import { MarketOptionData } from "../../types/market";
import { storeMarketData } from "../../ml/dataCollector";

/**
 * Escaneia o mercado procurando oportunidades de Box Spread
 * 
 * @param pair - Par negociado (BTC, ETH, etc)
 * @param expiryDays - Dias até o vencimento
 * @returns Array com todos os boxes encontrados e seus scores
 * 
 * @example
 * // Busca boxes para BTC com vencimento em 7 dias
 * const opportunities = await scanBoxSpread("BTC", 7);
 * opportunities.forEach(op => {
 *   console.log(`Box ${op.box.strikes[0]}-${op.box.strikes[1]}: Score ${op.score}`);
 * });
 */
export async function scanBoxSpread(
  pair: string,
  expiryDays: number
): Promise<BoxSpreadResult[]> {
  // 1. Busca dados de mercado (preços das opções)
  // Usa provider que escolhe automaticamente entre mock e Bybit real
  const marketData: MarketOptionData = await getMarketData(pair, expiryDays);

  // 2. Armazena dados de mercado para treinamento ML (não bloqueia execução)
  try {
    storeMarketData(pair, marketData);
  } catch (err) {
    console.warn(`Erro ao armazenar dados de mercado para ML:`, err);
  }

  // 3. Extrai todos os strikes disponíveis (ordenados)
  const strikes = marketData.strikes.map((s) => s.strike).sort((a, b) => a - b);

  // 4. Array para armazenar os resultados encontrados
  const results: BoxSpreadResult[] = [];

  // 5. Itera sobre todos os pares de strikes consecutivos
  // Para cada par (strike[i], strike[i+1]), monta um box
  for (let i = 0; i < strikes.length - 1; i++) {
    const k1 = strikes[i];      // Strike inferior
    const k2 = strikes[i + 1];  // Strike superior

    try {
      // 5. Calcula a estrutura completa do box
      const box = calculateBoxSpread(pair, expiryDays, k1, k2, marketData);

      // 6. Calcula o score (matemático + ML se disponível)
      const score = await calculateBoxScore(box, marketData);

      // 8. Adiciona o resultado encontrado
      results.push({
        box,
        score,
        marketData: {
          spot: marketData.spot,
          ivCall: marketData.ivCall,
          ivPut: marketData.ivPut,
        },
      });
    } catch (error) {
      // Se houver erro no cálculo (ex: preços não encontrados), ignora esse box
      console.warn(`Erro ao calcular box ${k1}-${k2}:`, error);
    }
  }

  // 9. Retorna todos os boxes encontrados
  return results;
}

