/**
 * TIPOS ESPECÍFICOS DA ESTRATÉGIA BOX SPREAD
 * 
 * Tipos e interfaces exclusivos para a estratégia Box Spread.
 * Cada estratégia deve ter seus próprios tipos isolados.
 */

import { OptionLeg } from "../../types/market";

/**
 * Estrutura completa de um Box Spread
 * Box = Long CALL K1 + Short CALL K2 + Long PUT K2 + Short PUT K1
 * Onde K1 < K2
 * 
 * É uma estratégia sem risco direcional: o lucro é fixo = (K2 - K1) - custo
 */
export interface BoxSpreadStructure {
  /** Par negociado (ex: BTC, ETH) */
  pair: string;
  /** Dias até o vencimento */
  expiryDays: number;
  /** Strikes do box: [K1 (inferior), K2 (superior)] */
  strikes: [number, number];
  /** Array com as 4 pernas do box */
  legs: OptionLeg[];
  /** Custo líquido total para montar o box (quanto você paga) */
  cost: number;
  /** Lucro máximo garantido no vencimento = (K2 - K1) - cost */
  maxProfit: number;
  /** Retorno anualizado percentual: (maxProfit / cost) * (365 / expiryDays) * 100 */
  annualizedReturn: number;
}

/**
 * Resultado da análise de um Box Spread
 */
export interface BoxSpreadResult {
  /** Estrutura completa do box calculado */
  box: BoxSpreadStructure;
  /** Score matemático (0-100) indicando qualidade da oportunidade */
  score: number;
  /** Dados adicionais do mercado usado no cálculo */
  marketData?: {
    spot: number;
    ivCall: number;
    ivPut: number;
  };
}

