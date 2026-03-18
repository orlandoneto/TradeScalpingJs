/**
 * PROVIDER DE DADOS DE MERCADO
 * 
 * Abstraction layer que permite escolher entre dados mockados ou reais da Bybit.
 * Facilita desenvolvimento (mock) e produção (Bybit real).
 * 
 * USO:
 * - Desenvolvimento: usar "mock" (não precisa de conexão)
 * - Produção: usar "bybit" (requer conexão com API)
 */

import { CONFIG } from "../config/env";
import { MarketOptionData } from "../types/market";
import { getMockOptionPrices } from "./marketData.mock";
import { BybitMarketService } from "./bybit/BybitMarketService";

/**
 * Instância singleton do serviço Bybit (lazy initialization)
 */
let bybitService: BybitMarketService | null = null;

/**
 * Obtém dados de mercado para um par específico
 * Escolhe automaticamente entre mock e Bybit baseado na configuração
 * 
 * @param pair - Par negociado (BTC, ETH, etc)
 * @param expiryDays - Dias até o vencimento (usado apenas com Bybit real)
 * @returns Dados de mercado formatados
 * 
 * @example
 * // Usa mock ou Bybit conforme CONFIG.marketDataSource
 * const market = await getMarketData("BTC", 7);
 */
export async function getMarketData(
  pair: string,
  expiryDays: number
): Promise<MarketOptionData> {
  // Escolhe fonte de dados baseado na configuração
  if (CONFIG.marketDataSource === "bybit") {
    // Usa dados reais da Bybit
    if (!bybitService) {
      bybitService = new BybitMarketService();
    }

    try {
      return await bybitService.getOptionPrices(pair, expiryDays);
    } catch (error) {
      console.error(
        `Erro ao buscar dados da Bybit, usando mock como fallback:`,
        error
      );
      // Fallback para mock em caso de erro
      return getMockOptionPrices(pair);
    }
  } else {
    // Usa dados mockados (desenvolvimento/testes)
    return getMockOptionPrices(pair);
  }
}

/**
 * Verifica se está usando dados reais ou mockados
 * 
 * @returns true se usando Bybit real, false se mock
 */
export function isUsingRealData(): boolean {
  return CONFIG.marketDataSource === "bybit";
}

