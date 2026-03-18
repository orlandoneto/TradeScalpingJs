/**
 * CALCULADORA DE BOX SPREAD
 * 
 * Responsável por calcular a estrutura completa de um Box Spread.
 * 
 * BOX SPREAD - CONCEITO:
 * ======================
 * É uma combinação de 4 opções que cria um lucro fixo sem risco direcional.
 * 
 * ESTRUTURA:
 * - Long CALL K1  (compra CALL no strike inferior)
 * - Short CALL K2 (vende CALL no strike superior)
 * - Long PUT K2   (compra PUT no strike superior)
 * - Short PUT K1  (vende PUT no strike inferior)
 * 
 * Onde K1 < K2 (strike inferior < strike superior)
 * 
 * RESULTADO:
 * - No vencimento, o payoff é sempre (K2 - K1), independente do preço spot
 * - Se o custo for menor que (K2 - K1), você tem lucro garantido
 * - É uma estratégia de arbitragem que aproveita ineficiências de preços
 */

import { BoxSpreadStructure, BoxSpreadResult } from "./types";
import { MarketOptionData } from "../../types/market";

/**
 * Calcula a estrutura completa de um Box Spread
 * 
 * @param pair - Par negociado (BTC, ETH, etc)
 * @param expiryDays - Dias até o vencimento
 * @param k1 - Strike inferior (menor)
 * @param k2 - Strike superior (maior)
 * @param marketData - Dados de mercado com preços das opções
 * @returns Estrutura completa do box calculado
 * 
 * @example
 * // Para BTC com strikes 59000 e 60000:
 * const box = calculateBoxSpread("BTC", 7, 59000, 60000, marketData);
 * console.log(box.cost); // Custo total
 * console.log(box.maxProfit); // Lucro garantido
 */
export function calculateBoxSpread(
  pair: string,
  expiryDays: number,
  k1: number,
  k2: number,
  marketData: MarketOptionData
): BoxSpreadStructure {
  // Validação: K1 deve ser menor que K2
  if (k1 >= k2) {
    throw new Error(`Strike inferior (${k1}) deve ser menor que strike superior (${k2})`);
  }

  // Busca os preços das opções nos strikes especificados
  const pricesK1 = marketData.strikes.find((s) => s.strike === k1);
  const pricesK2 = marketData.strikes.find((s) => s.strike === k2);

  if (!pricesK1 || !pricesK2) {
    throw new Error(`Preços não encontrados para strikes ${k1} ou ${k2}`);
  }

  // Monta as 4 pernas do box
  // 1. Long CALL K1: você compra, então paga o preço (DEBIT)
  const callLongPrice = pricesK1.call;

  // 2. Short CALL K2: você vende, então recebe o preço (CREDIT)
  const callShortPrice = pricesK2.call;

  // 3. Long PUT K2: você compra, então paga o preço (DEBIT)
  const putLongPrice = pricesK2.put;

  // 4. Short PUT K1: você vende, então recebe o preço (CREDIT)
  const putShortPrice = pricesK1.put;

  // CÁLCULO DO CUSTO LÍQUIDO
  // Custo = o que você paga - o que você recebe
  // DEBIT (paga): callLong + putLong
  // CREDIT (recebe): callShort + putShort
  const cost =
    callLongPrice -      // Paga
    callShortPrice +     // Recebe (então subtrai)
    putLongPrice -       // Paga
    putShortPrice;       // Recebe (então subtrai)

  // CÁLCULO DO LUCRO MÁXIMO
  // No vencimento, o payoff do box é sempre (K2 - K1), independente do spot
  // Lucro = Payoff - Custo = (K2 - K1) - cost
  const strikeDiff = k2 - k1;
  const maxProfit = strikeDiff - cost;

  // CÁLCULO DO RETORNO ANUALIZADO
  // Retorno = (lucro / custo) * (365 / dias_vencimento) * 100
  // Isso permite comparar boxes com diferentes vencimentos
  const annualizedReturn = cost > 0
    ? (maxProfit / cost) * (365 / expiryDays) * 100
    : 0;

  // Monta o array com as 4 pernas
  const legs = [
    { type: "CALL" as const, side: "LONG" as const, strike: k1, price: callLongPrice },
    { type: "CALL" as const, side: "SHORT" as const, strike: k2, price: callShortPrice },
    { type: "PUT" as const, side: "LONG" as const, strike: k2, price: putLongPrice },
    { type: "PUT" as const, side: "SHORT" as const, strike: k1, price: putShortPrice },
  ];

  // Retorna a estrutura completa do box
  return {
    pair,
    expiryDays,
    strikes: [k1, k2],
    legs,
    cost,
    maxProfit,
    annualizedReturn,
  };
}

