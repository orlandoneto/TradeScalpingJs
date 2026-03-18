/**
 * MODELOS DE MACHINE LEARNING
 * 
 * Implementa modelos de ML para predição de qualidade de boxes:
 * - Logistic Regression (para score binário: bom/ruim)
 * - Random Forest (para score contínuo e features importantes)
 * 
 * MODELOS RECOMENDADOS (sem deep learning pesado):
 * - Logistic Regression ✅
 * - Random Forest ✅
 * - XGBoost (via JS wrapper - pode ser adicionado futuramente)
 */

// @ts-ignore - ml-logistic-regression não tem tipos TypeScript
import LogisticRegression from "ml-logistic-regression";
import { RandomForestRegression as RandomForest } from "ml-random-forest";

/**
 * Interface para um modelo treinado
 */
export interface TrainedModel {
  type: "logistic_regression" | "random_forest";
  model: any;
  accuracy?: number;
  trainedAt: number;
}

/**
 * Treina modelo Logistic Regression
 * 
 * @param features - Array de arrays de features (X)
 * @param labels - Array de labels binários (0 = ruim, 1 = bom) (y)
 * @returns Modelo treinado
 */
export function trainLogisticRegression(
  features: number[][],
  labels: number[]
): TrainedModel {
  if (features.length !== labels.length) {
    throw new Error("Features e labels devem ter o mesmo tamanho");
  }

  if (features.length === 0) {
    throw new Error("Conjunto de treinamento vazio");
  }

  // Cria e treina modelo
  const model = new LogisticRegression({
    numSteps: 1000,
    learningRate: 0.1,
  });

  model.train(features, labels);

  return {
    type: "logistic_regression",
    model,
    trainedAt: Date.now(),
  };
}

/**
 * Treina modelo Random Forest
 * 
 * @param features - Array de arrays de features (X)
 * @param labels - Array de labels (scores 0-1) (y)
 * @param options - Opções de treinamento
 * @returns Modelo treinado
 */
export function trainRandomForest(
  features: number[][],
  labels: number[],
  options?: {
    maxFeatures?: number;
    nEstimators?: number;
  }
): TrainedModel {
  if (features.length !== labels.length) {
    throw new Error("Features e labels devem ter o mesmo tamanho");
  }

  if (features.length === 0) {
    throw new Error("Conjunto de treinamento vazio");
  }

  // Configurações padrão
  const maxFeatures = options?.maxFeatures || Math.sqrt(features[0].length);
  const nEstimators = options?.nEstimators || 100;

  // Cria e treina modelo
  const model = new RandomForest({
    maxFeatures: Math.floor(maxFeatures),
    nEstimators: nEstimators,
    seed: 42, // Para reprodutibilidade
  });

  model.train(features, labels);

  return {
    type: "random_forest",
    model,
    trainedAt: Date.now(),
  };
}

/**
 * Prediz score usando modelo treinado
 * 
 * @param model - Modelo treinado
 * @param features - Features do box (array de números)
 * @returns Score predito (0-1)
 */
export function predictScore(
  model: TrainedModel,
  features: number[]
): number {
  if (model.type === "logistic_regression") {
    // Logistic Regression retorna probabilidade [0, 1]
    const prediction = model.model.predict([features]);
    return Array.isArray(prediction) ? prediction[0] : prediction;
  } else if (model.type === "random_forest") {
    // Random Forest retorna score direto
    const prediction = model.model.predict([features]);
    return Array.isArray(prediction) ? prediction[0] : prediction;
  } else {
    throw new Error(`Tipo de modelo não suportado: ${model.type}`);
  }
}

/**
 * Salva modelo treinado (serializa para JSON)
 * 
 * @param model - Modelo treinado
 * @returns JSON string do modelo
 */
export function serializeModel(model: TrainedModel): string {
  // Nota: ml-logistic-regression e ml-random-forest não têm serialização direta
  // Em produção, considere usar bibliotecas que suportam serialização
  // ou implementar método customizado
  return JSON.stringify({
    type: model.type,
    trainedAt: model.trainedAt,
    accuracy: model.accuracy,
    // Modelo não serializável diretamente - precisa ser retreinado
    // TODO: Implementar serialização customizada ou usar biblioteca que suporte
  });
}

