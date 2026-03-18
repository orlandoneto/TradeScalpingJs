/**
 * CONFIGURAÇÕES GLOBAIS DO BOT
 * 
 * Centraliza todas as configurações do sistema.
 * Ajuste esses valores conforme sua estratégia e capital disponível.
 * 
 * IMPORTANTE: Carrega variáveis de ambiente do arquivo .env
 */

// Carrega variáveis de ambiente do arquivo .env (se existir)
import dotenv from "dotenv";
import * as path from "path";

// Determina qual arquivo .env carregar baseado em NODE_ENV
// Se NODE_ENV não estiver definido, tenta carregar .env normal, senão .env.test
const envFile = process.env.NODE_ENV === "production" 
  ? ".env.production"
  : process.env.NODE_ENV === "test"
  ? ".env.test"
  : ".env"; // Fallback para .env padrão

// Carrega o arquivo .env apropriado
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

/**
 * AMBIENTE: test ou production
 * 
 * IMPORTANTE: Alternar manualmente entre test e production.
 * - test: Dados mockados, sem risco
 * - production: Dados reais, modo somente leitura
 */
export const ENVIRONMENT = (process.env.ENVIRONMENT || "test") as "test" | "production";

/**
 * Configurações da Bybit API
 * IMPORTANTE: Para usar modo real, defina as variáveis de ambiente:
 * - BYBIT_API_KEY (opcional, necessário apenas para dados privados)
 * - BYBIT_API_SECRET (opcional, necessário apenas para dados privados)
 * 
 * Para modo SOMENTE LEITURA (dados públicos), não é necessário API key.
 */
export const BYBIT_CONFIG = {
  /** Usa testnet (true) ou produção (false) - forçado para true se ENVIRONMENT=test */
  testnet: ENVIRONMENT === "test" ? true : process.env.BYBIT_TESTNET === "true",
  
  /** API Key (opcional para dados públicos) */
  apiKey: process.env.BYBIT_API_KEY || "",
  
  /** API Secret (opcional para dados públicos) */
  apiSecret: process.env.BYBIT_API_SECRET || "",
  
  /** Base URL da API (será definido automaticamente baseado em testnet) */
  baseUrl: process.env.BYBIT_BASE_URL || undefined,
};

/**
 * Configurações de regras de segurança
 */
export const SAFETY_CONFIG = {
  /** Percentual máximo de perda permitida (0.01 = 1%) */
  maxLossPct: 0.01,
  
  /** Prêmio mínimo exigido em USDT */
  minPremium: 100,
  
  /** Percentual do prêmio para fechar posição (0.70 = 70%) */
  closePositionAtProfitPct: 0.70,
  
  /** Horas antes de eventos econômicos para bloquear operações */
  hoursBeforeEconomicEvent: 24,
  
  /** Multiplicador máximo para distância PUT vs CALL (1.5 = PUT não pode estar 1.5x mais distante) */
  maxPutCallDistanceRatio: 1.5,
};

/**
 * Configurações de Machine Learning
 */
export const ML_CONFIG = {
  /** Usar ML para complementar score matemático (true/false) */
  enabled: process.env.ML_ENABLED !== "false", // Default: true
  
  /** Peso do score ML vs score matemático (0.0 = só matemático, 1.0 = só ML) */
  mlWeight: parseFloat(process.env.ML_WEIGHT || "0.5"),
  
  /** Número mínimo de execuções necessárias para treinar modelo */
  minTrainingExecutions: parseInt(process.env.ML_MIN_TRAINING_EXECUTIONS || "50"),
  
  /** Retreinar modelo automaticamente a cada N execuções */
  retrainInterval: parseInt(process.env.ML_RETRAIN_INTERVAL || "100"),
};

/**
 * Configurações de execução de ordens
 */
export const EXECUTION_CONFIG = {
  /** Habilitar execução automática de ordens (false = apenas confirmação manual) */
  autoExecute: process.env.AUTO_EXECUTE === "true",

  /** Confirmar antes de executar (mesmo com autoExecute=true) */
  requireConfirmation: process.env.REQUIRE_CONFIRMATION !== "false",

  /** Modo de execução: "market" (imediato) ou "limit" (preço específico) */
  orderType: (process.env.ORDER_TYPE || "market") as "market" | "limit",
};

/**
 * Configurações de auto-roll
 */
export const AUTOROLL_CONFIG = {
  /** Habilitar auto-roll */
  enabled: process.env.AUTOROLL_ENABLED === "true",

  /** Horas antes do vencimento para fazer roll */
  hoursBeforeExpiry: parseInt(process.env.AUTOROLL_HOURS_BEFORE || "24"),

  /** Vencimento alvo para nova posição (em dias, undefined = mesmo que original) */
  targetExpiryDays: process.env.AUTOROLL_TARGET_EXPIRY 
    ? parseInt(process.env.AUTOROLL_TARGET_EXPIRY)
    : undefined,

  /** Manter mesmos strikes ao fazer roll */
  keepSameStrikes: process.env.AUTOROLL_KEEP_STRIKES !== "false",
};

export const CONFIG = {
  /** Capital total disponível para trading (em USD ou base currency) */
  capitalTotal: 17000,

  /** Percentual máximo de capital que pode ser alocado em um único box (0.01 = 1% padrão conservador) */
  maxCapitalPerBoxPct: parseFloat(process.env.MAX_CAPITAL_PER_BOX_PCT || "0.01"),

  /** Permite múltiplas posições simultâneas (false = single box, uma operação por vez) */
  allowMultiplePositions: process.env.ALLOW_MULTIPLE_POSITIONS === "true",

  /** Score mínimo necessário para considerar uma oportunidade (0-100) */
  minScoreToTrade: 70,

  /** Pares de criptomoedas que o bot deve analisar */
  targetPairs: ["BTC", "ETH"],

  /** Vencimentos em dias que devem ser escaneados */
  expiriesDays: [7, 15, 30],

  /** Estratégias ativas (nome das estratégias que devem ser executadas) */
  activeStrategies: ["boxSpread"],

  /** Fonte de dados de mercado: "mock" ou "bybit" - forçado para "mock" se ENVIRONMENT=test */
  marketDataSource: (ENVIRONMENT === "test" 
    ? "mock" 
    : (process.env.MARKET_DATA_SOURCE || "mock")) as "mock" | "bybit",
  
  /** Configurações de segurança */
  safety: SAFETY_CONFIG,
  
  /** Configurações de Machine Learning */
  ml: ML_CONFIG,

  /** Configurações de execução */
  execution: EXECUTION_CONFIG,

  /** Configurações de auto-roll */
  autoroll: AUTOROLL_CONFIG,
};
