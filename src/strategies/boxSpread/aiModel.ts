/**
 * MODELO DE IA PARA BOX SPREAD
 * 
 * Integração completa com Machine Learning usando ml.js.
 * 
 * MODELOS DISPONÍVEIS:
 * - Logistic Regression (classificação binária)
 * - Random Forest (regressão/classificação)
 * 
 * FEATURES UTILIZADAS:
 * - IV atual e histórica
 * - Skew
 * - Range de preços (7d, 30d)
 * - Funding rate
 * - Volume
 * - Tempo até vencimento
 * - Características do box (strikes, spread, etc)
 */

import { TrainedModel, predictScore } from "../../ml/models";
import { extractFeatures, featuresToArray } from "../../ml/featureExtractor";
import { trainAllModels } from "../../ml/modelTrainer";
import { BoxSpreadStructure } from "./types";
import { MarketOptionData } from "../../types/market";

/**
 * Modelo treinado (singleton)
 */
let trainedModel: TrainedModel | null = null;

/**
 * Obtém o modelo de IA treinado
 * 
 * @param retrain - Se true, retreina o modelo (mesmo que já exista)
 * @returns Modelo treinado ou null se não houver dados suficientes
 */
export function getBoxSpreadAIModel(retrain: boolean = false): TrainedModel | null {
  if (trainedModel && !retrain) {
    return trainedModel;
  }

  // Tenta treinar modelo (silenciosamente se não houver dados)
  try {
    const model = trainAllModels();
    if (model) {
      trainedModel = model;
      console.log(`✅ Modelo ML treinado: ${model.type} (accuracy: ${((model.accuracy || 0) * 100).toFixed(2)}%)`);
    }
  } catch (error) {
    // Erro silencioso - modelo simplesmente não estará disponível
  }

  return trainedModel;
}

/**
 * Usa o modelo de IA para prever a qualidade de um Box Spread
 * 
 * @param box - Estrutura do box
 * @param marketData - Dados de mercado
 * @param model - Modelo de IA (opcional, usa modelo treinado se não fornecido)
 * @returns Score predito pelo modelo (0-100) ou null se modelo não disponível
 */
export async function predictWithAI(
  box: BoxSpreadStructure,
  marketData: MarketOptionData,
  model?: TrainedModel
): Promise<number | null> {
  const mlModel = model || getBoxSpreadAIModel();

  if (!mlModel) {
    return null;
  }

  try {
    // Extrai features do box
    const features = await extractFeatures(box, marketData);
    const featureArray = featuresToArray(features);

    // Faz predição
    const prediction = predictScore(mlModel, featureArray);

    // Normaliza para 0-100 (prediction já vem em 0-1)
    return Math.max(0, Math.min(100, prediction * 100));
  } catch (error) {
    console.error("Erro ao fazer predição com ML:", error);
    return null;
  }
}

/**
 * Extrai features de um box para usar no modelo de IA
 * (Wrapper para manter compatibilidade)
 * 
 * @param box - Estrutura do box
 * @param marketData - Dados de mercado
 * @returns Array de features numéricas
 */
export async function extractBoxFeatures(
  box: BoxSpreadStructure,
  marketData: MarketOptionData
): Promise<number[]> {
  const features = await extractFeatures(box, marketData);
  return featuresToArray(features);
}

