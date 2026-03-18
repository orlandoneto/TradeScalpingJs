/**
 * MOCK DE DADOS DE MERCADO
 * 
 * Simula dados da Bybit para desenvolvimento e testes.
 * 
 * FUTURO: Substituir por integração real com Bybit via REST API ou WebSocket.
 * 
 * ESTRUTURA DOS DADOS:
 * - spot: Preço spot atual do ativo
 * - ivCall: Volatilidade implícita média das opções CALL
 * - ivPut: Volatilidade implícita média das opções PUT
 * - strikes: Array com preços de opções em diferentes strikes
 */

import { MarketOptionData } from "../types/market";

/**
 * Retorna dados mockados de mercado para um par específico
 * 
 * @param pair - Par negociado (BTC, ETH, etc)
 * @returns Dados de mercado com preços de opções
 * 
 * @example
 * const market = getMockOptionPrices("BTC");
 * console.log(market.spot); // Preço spot
 * console.log(market.strikes); // Array de strikes disponíveis
 */
export function getMockOptionPrices(pair: string): MarketOptionData {
  // Define o preço spot baseado no par
  // BTC: ~$60,000, ETH: ~$3,000
  const isBTC = pair === "BTC";
  const spot = isBTC ? 60000 : 3000;
  
  // Define o intervalo entre strikes
  // BTC: $1,000, ETH: $100
  const strikeStep = isBTC ? 1000 : 100;

  // Retorna estrutura de dados de mercado
  return {
    /** Preço spot atual do ativo subjacente */
    spot,
    
    /** Volatilidade implícita média das CALLs (55% neste exemplo) */
    ivCall: 0.55,
    
    /** Volatilidade implícita média das PUTs (60% neste exemplo) */
    ivPut: 0.60,
    
    /** Array com preços de opções em diferentes strikes */
    strikes: [
      {
        strike: spot - strikeStep,  // Strike abaixo do spot
        call: 520,  // Preço da CALL neste strike
        put: 480,   // Preço da PUT neste strike
      },
      {
        strike: spot,  // Strike ATM (at-the-money)
        call: 420,
        put: 530,
      },
      {
        strike: spot + strikeStep,  // Strike acima do spot
        call: 340,
        put: 610,
      },
    ],
  };
}
