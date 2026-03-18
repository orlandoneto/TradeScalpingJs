/**
 * TREINADOR DE MODELOS ML
 * 
 * Prepara dados e treina modelos de ML usando dados históricos.
 * 
 * FLUXO:
 * 1. Carrega dados históricos do banco
 * 2. Extrai features e labels
 * 3. Divide em treino/validação
 * 4. Treina modelos
 * 5. Avalia performance
 * 6. Retorna melhor modelo
 */

import { getDatabase } from "./database";
import { trainLogisticRegression, trainRandomForest, TrainedModel } from "./models";

/**
 * Prepara dados de treinamento a partir do banco de dados
 * 
 * @param minExecutions - Número mínimo de execuções necessárias para treinar
 * @returns Dados de treinamento (features e labels)
 */
export function prepareTrainingData(minExecutions: number = 50): {
  features: number[][];
  labels: number[];
} | null {
  const db = getDatabase();

  // Busca execuções com resultados (labels)
  const executions = db
    .prepare(`
    SELECT 
      be.*,
      md.iv_call,
      md.iv_put,
      md.spot_price,
      md.volume_24h,
      md.funding_rate,
      md.price_range_7d,
      md.price_range_30d
    FROM box_executions be
    LEFT JOIN market_data md ON be.market_data_id = md.id
    WHERE be.actual_profit IS NOT NULL
    ORDER BY be.timestamp DESC
    LIMIT 1000
  `)
    .all();

  if (executions.length < minExecutions) {
    // Silenciosamente retorna null se não houver dados suficientes
    // (não precisa logar toda vez)
    return null;
  }

  const features: number[][] = [];
  const labels: number[] = [];

  for (const exec of executions as any[]) {
    // Cria features a partir dos dados históricos
    const featureVector = createFeatureVector(exec);
    features.push(featureVector);

    // Label: 1 se lucro >= 50% do esperado, 0 caso contrário
    // (pode ser ajustado conforme necessário)
    const profitRatio = exec.max_profit_expected > 0
      ? exec.actual_profit / exec.max_profit_expected
      : 0;
    const label = profitRatio >= 0.5 ? 1 : 0;
    labels.push(label);
  }

  return { features, labels };
}

/**
 * Cria vetor de features a partir de dados de execução
 */
function createFeatureVector(exec: any): number[] {
  const ivSkew = exec.iv_call > 0 ? exec.iv_put / exec.iv_call : 0;
  const spreadWidth = exec.strike_high - exec.strike_low;
  const spreadWidthPct = exec.spot_price > 0 ? spreadWidth / exec.spot_price : 0;
  const profitCostRatio = exec.cost > 0 ? exec.max_profit_expected / exec.cost : 0;
  const strikeLowDistance = exec.spot_price > 0
    ? (exec.spot_price - exec.strike_low) / exec.spot_price
    : 0;
  const strikeHighDistance = exec.spot_price > 0
    ? (exec.strike_high - exec.spot_price) / exec.spot_price
    : 0;

  return [
    exec.iv_call || 0,
    exec.iv_put || 0,
    ivSkew,
    exec.spot_price || 0,
    exec.price_range_7d || 0,
    exec.price_range_30d || 0,
    exec.volume_24h || 0,
    exec.funding_rate || 0,
    exec.expiry_days || 0,
    exec.strike_low || 0,
    exec.strike_high || 0,
    spreadWidth,
    spreadWidthPct,
    exec.cost || 0,
    exec.max_profit_expected || 0,
    profitCostRatio,
    strikeLowDistance,
    strikeHighDistance,
  ];
}

/**
 * Treina todos os modelos e retorna o melhor
 * 
 * @returns Melhor modelo treinado ou null se não houver dados suficientes
 */
export function trainAllModels(): TrainedModel | null {
  const trainingData = prepareTrainingData(50);

  if (!trainingData) {
    return null;
  }

  const { features, labels } = trainingData;

  // Divide em treino (80%) e validação (20%)
  const splitIndex = Math.floor(features.length * 0.8);
  const trainFeatures = features.slice(0, splitIndex);
  const trainLabels = labels.slice(0, splitIndex);
  const valFeatures = features.slice(splitIndex);
  const valLabels = labels.slice(splitIndex);

  // Treina Logistic Regression
  console.log("Treinando Logistic Regression...");
  const lrModel = trainLogisticRegression(trainFeatures, trainLabels);
  const lrAccuracy = evaluateModel(lrModel, valFeatures, valLabels);

  // Treina Random Forest
  console.log("Treinando Random Forest...");
  const rfModel = trainRandomForest(trainFeatures, trainLabels, {
    nEstimators: 100,
  });
  const rfAccuracy = evaluateModel(rfModel, valFeatures, valLabels);

  console.log(`Logistic Regression Accuracy: ${(lrAccuracy * 100).toFixed(2)}%`);
  console.log(`Random Forest Accuracy: ${(rfAccuracy * 100).toFixed(2)}%`);

  // Retorna modelo com melhor accuracy
  if (rfAccuracy > lrAccuracy) {
    rfModel.accuracy = rfAccuracy;
    return rfModel;
  } else {
    lrModel.accuracy = lrAccuracy;
    return lrModel;
  }
}

/**
 * Avalia performance do modelo
 */
function evaluateModel(
  model: TrainedModel,
  features: number[][],
  labels: number[]
): number {
  let correct = 0;

  for (let i = 0; i < features.length; i++) {
    const prediction = model.model.predict([features[i]]);
    const predValue = Array.isArray(prediction) ? prediction[0] : prediction;
    const predLabel = predValue >= 0.5 ? 1 : 0;

    if (predLabel === labels[i]) {
      correct++;
    }
  }

  return correct / features.length;
}

