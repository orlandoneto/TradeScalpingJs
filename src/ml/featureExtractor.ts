/**
 * EXTRATOR DE FEATURES PARA MACHINE LEARNING
 * 
 * Extrai features de mercado e do box para alimentar os modelos de ML.
 * 
 * FEATURES EXTRADAS (conforme especificação):
 * 1. IV atual (call e put)
 * 2. IV histórica (média dos últimos N dias)
 * 3. Skew (ivPut / ivCall)
 * 4. Range dos últimos dias (7d, 30d)
 * 5. Funding rate
 * 6. Volume
 * 7. Tempo até vencimento
 * 
 * OUTPUT DO MODELO:
 * - Score de entrada (0-1)
 * - Melhor prazo
 * - Agressividade da PUT
 */

import { BoxSpreadStructure } from "../strategies/boxSpread/types";
import { MarketOptionData } from "../types/market";
import { getDatabase } from "./database";

/**
 * Features extraídas de um box e dados de mercado
 */
export interface BoxFeatures {
  // IV Features
  ivCall: number;
  ivPut: number;
  ivSkew: number; // ivPut / ivCall
  ivCallHistorical: number; // Média IV call últimos 30 dias
  ivPutHistorical: number; // Média IV put últimos 30 dias

  // Price Features
  spotPrice: number;
  priceRange7d: number; // (high - low) / spot nos últimos 7 dias
  priceRange30d: number; // (high - low) / spot nos últimos 30 dias

  // Market Features
  volume24h: number;
  fundingRate: number;

  // Box Features
  expiryDays: number;
  strikeLow: number;
  strikeHigh: number;
  spreadWidth: number; // strikeHigh - strikeLow
  spreadWidthPct: number; // spreadWidth / spotPrice
  cost: number;
  maxProfit: number;
  profitCostRatio: number; // maxProfit / cost
  annualizedReturn: number;

  // Derived Features
  strikeLowDistance: number; // (spot - strikeLow) / spot
  strikeHighDistance: number; // (strikeHigh - spot) / spot
}

/**
 * Extrai features completas de um box e dados de mercado
 * 
 * @param box - Estrutura do box
 * @param marketData - Dados de mercado atuais
 * @param historicalData - Dados históricos (opcional, busca do DB se não fornecido)
 * @returns Features extraídas
 */
export async function extractFeatures(
  box: BoxSpreadStructure,
  marketData: MarketOptionData
): Promise<BoxFeatures> {
  const db = getDatabase();
  const spot = marketData.spot;

  // Busca dados históricos do banco (últimos 30 dias)
  const historicalData = getHistoricalMarketData(db, box.pair, 30);

  // Calcula IV histórica (média dos últimos 30 dias)
  const ivCallHistorical = calculateAverageIV(historicalData, "call");
  const ivPutHistorical = calculateAverageIV(historicalData, "put");

  // Calcula ranges de preço históricos
  const priceRanges = calculatePriceRanges(historicalData, spot);

  // Busca funding rate atual (placeholder - integrar com Bybit futuramente)
  const fundingRate = await getFundingRate(box.pair);

  // Calcula distâncias dos strikes ao spot
  const strikeLowDistance = (spot - box.strikes[0]) / spot;
  const strikeHighDistance = (box.strikes[1] - spot) / spot;
  const spreadWidth = box.strikes[1] - box.strikes[0];
  const spreadWidthPct = spreadWidth / spot;

  const features: BoxFeatures = {
    // IV Features
    ivCall: marketData.ivCall,
    ivPut: marketData.ivPut,
    ivSkew: marketData.ivCall > 0 ? marketData.ivPut / marketData.ivCall : 0,
    ivCallHistorical: ivCallHistorical || marketData.ivCall, // Fallback para IV atual
    ivPutHistorical: ivPutHistorical || marketData.ivPut,

    // Price Features
    spotPrice: spot,
    priceRange7d: priceRanges.range7d,
    priceRange30d: priceRanges.range30d,

    // Market Features
    volume24h: 0, // TODO: Buscar volume real da Bybit
    fundingRate: fundingRate,

    // Box Features
    expiryDays: box.expiryDays,
    strikeLow: box.strikes[0],
    strikeHigh: box.strikes[1],
    spreadWidth: spreadWidth,
    spreadWidthPct: spreadWidthPct,
    cost: box.cost,
    maxProfit: box.maxProfit,
    profitCostRatio: box.cost > 0 ? box.maxProfit / box.cost : 0,
    annualizedReturn: box.annualizedReturn,

    // Derived Features
    strikeLowDistance: strikeLowDistance,
    strikeHighDistance: strikeHighDistance,
  };

  return features;
}

/**
 * Converte features para array numérico (formato para ML)
 * 
 * @param features - Features extraídas
 * @returns Array de números na ordem específica
 */
export function featuresToArray(features: BoxFeatures): number[] {
  return [
    features.ivCall,
    features.ivPut,
    features.ivSkew,
    features.ivCallHistorical,
    features.ivPutHistorical,
    features.spotPrice,
    features.priceRange7d,
    features.priceRange30d,
    features.volume24h,
    features.fundingRate,
    features.expiryDays,
    features.strikeLow,
    features.strikeHigh,
    features.spreadWidth,
    features.spreadWidthPct,
    features.cost,
    features.maxProfit,
    features.profitCostRatio,
    features.annualizedReturn,
    features.strikeLowDistance,
    features.strikeHighDistance,
  ];
}

/**
 * Busca dados históricos de mercado do banco
 */
function getHistoricalMarketData(
  db: any,
  pair: string,
  days: number
): Array<{ iv_call: number; iv_put: number; spot_price: number; timestamp: number }> {
  const cutoffTimestamp = Date.now() - days * 24 * 60 * 60 * 1000;

  const stmt = db.prepare(`
    SELECT iv_call, iv_put, spot_price, timestamp
    FROM market_data
    WHERE pair = ? AND timestamp >= ?
    ORDER BY timestamp ASC
  `);

  return stmt.all(pair, cutoffTimestamp);
}

/**
 * Calcula IV histórica média
 */
function calculateAverageIV(
  historicalData: Array<{ iv_call: number; iv_put: number }>,
  type: "call" | "put"
): number {
  if (historicalData.length === 0) return 0;

  const key = type === "call" ? "iv_call" : "iv_put";
  const sum = historicalData.reduce((acc, row) => acc + (row[key] || 0), 0);
  return sum / historicalData.length;
}

/**
 * Calcula ranges de preço históricos
 */
function calculatePriceRanges(
  historicalData: Array<{ spot_price: number }>,
  currentSpot: number
): { range7d: number; range30d: number } {
  if (historicalData.length === 0) {
    return { range7d: 0, range30d: 0 };
  }

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const prices7d = historicalData
    .filter((row: any) => row.timestamp >= sevenDaysAgo)
    .map((row: any) => row.spot_price);
  const prices30d = historicalData
    .filter((row: any) => row.timestamp >= thirtyDaysAgo)
    .map((row: any) => row.spot_price);

  const range7d = prices7d.length > 0
    ? (Math.max(...prices7d) - Math.min(...prices7d)) / currentSpot
    : 0;
  const range30d = prices30d.length > 0
    ? (Math.max(...prices30d) - Math.min(...prices30d)) / currentSpot
    : 0;

  return { range7d, range30d };
}

/**
 * Busca funding rate (placeholder - integrar com Bybit futuramente)
 */
async function getFundingRate(pair: string): Promise<number> {
  // TODO: Integrar com Bybit API para buscar funding rate real
  // Por enquanto retorna 0
  return 0;
}

