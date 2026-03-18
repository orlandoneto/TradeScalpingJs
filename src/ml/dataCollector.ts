/**
 * COLETOR DE DADOS HISTÓRICOS
 * 
 * Coleta e armazena dados de mercado periodicamente para treinamento de modelos ML.
 * 
 * FUNÇÃO:
 * - Coleta dados de mercado (IV, spot, volume, etc)
 * - Armazena no banco de dados
 * - Prepara dados para treinamento
 */

import { MarketOptionData } from "../types/market";
import { getDatabase } from "./database";

/**
 * Armazena dados de mercado no banco de dados
 * 
 * @param pair - Par negociado (BTC, ETH, etc)
 * @param marketData - Dados de mercado atuais
 * @param volume24h - Volume 24h (opcional)
 * @param fundingRate - Funding rate (opcional)
 */
export function storeMarketData(
  pair: string,
  marketData: MarketOptionData,
  volume24h?: number,
  fundingRate?: number
): void {
  const db = getDatabase();
  const timestamp = Date.now();

  const ivSkew = marketData.ivCall > 0 ? marketData.ivPut / marketData.ivCall : 0;

  // Calcula ranges de preço (busca histórico para calcular)
  const historicalData = db
    .prepare(
      `
    SELECT spot_price, timestamp
    FROM market_data
    WHERE pair = ? AND timestamp >= ?
    ORDER BY timestamp ASC
  `
    )
    .all(pair, timestamp - 30 * 24 * 60 * 60 * 1000);

  const prices7d = historicalData
    .filter((row: any) => row.timestamp >= timestamp - 7 * 24 * 60 * 60 * 1000)
    .map((row: any) => row.spot_price);
  const prices30d = historicalData.map((row: any) => row.spot_price);

  const priceRange7d =
    prices7d.length > 0
      ? (Math.max(...prices7d) - Math.min(...prices7d)) / marketData.spot
      : 0;
  const priceRange30d =
    prices30d.length > 0
      ? (Math.max(...prices30d) - Math.min(...prices30d)) / marketData.spot
      : 0;

  const stmt = db.prepare(`
    INSERT INTO market_data (
      timestamp, pair, spot_price, iv_call, iv_put, iv_skew,
      volume_24h, funding_rate, price_range_7d, price_range_30d
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    timestamp,
    pair,
    marketData.spot,
    marketData.ivCall,
    marketData.ivPut,
    ivSkew,
    volume24h || null,
    fundingRate || null,
    priceRange7d,
    priceRange30d
  );
}

/**
 * Armazena resultado de execução de box (para labels de treinamento)
 * 
 * @param executionData - Dados da execução
 */
export function storeBoxExecution(executionData: {
  pair: string;
  expiryDays: number;
  strikeLow: number;
  strikeHigh: number;
  cost: number;
  maxProfitExpected: number;
  actualProfit?: number;
  profitPercentage?: number;
  finalScore?: number;
  marketDataId?: number;
}): number {
  const db = getDatabase();
  const timestamp = Date.now();

  const stmt = db.prepare(`
    INSERT INTO box_executions (
      timestamp, pair, expiry_days, strike_low, strike_high,
      cost, max_profit_expected, actual_profit, profit_percentage,
      final_score, market_data_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    timestamp,
    executionData.pair,
    executionData.expiryDays,
    executionData.strikeLow,
    executionData.strikeHigh,
    executionData.cost,
    executionData.maxProfitExpected,
    executionData.actualProfit || null,
    executionData.profitPercentage || null,
    executionData.finalScore || null,
    executionData.marketDataId || null
  );

  return Number(result.lastInsertRowid);
}

/**
 * Atualiza execução de box quando fechada (adiciona resultado final)
 */
export function updateBoxExecution(
  executionId: number,
  actualProfit: number,
  profitPercentage: number
): void {
  const db = getDatabase();
  const closedAt = Date.now();

  const stmt = db.prepare(`
    UPDATE box_executions
    SET actual_profit = ?, profit_percentage = ?, closed_at = ?
    WHERE id = ?
  `);

  stmt.run(actualProfit, profitPercentage, closedAt, executionId);
}

