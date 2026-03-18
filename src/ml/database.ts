/**
 * BANCO DE DADOS SQLITE PARA DADOS HISTÓRICOS
 * 
 * Armazena dados históricos de mercado e execuções para treinamento de modelos ML.
 * 
 * ESTRUTURA:
 * - market_data: Dados históricos de mercado (IV, spot, volume, etc)
 * - box_executions: Execuções de boxes com resultados (para labels de treinamento)
 * - ml_predictions: Predições feitas pelos modelos (para validação)
 */

import Database from "better-sqlite3";
import * as path from "path";
import * as fs from "fs";

/**
 * Caminho do banco de dados
 */
const DB_PATH = path.join(process.cwd(), "data", "ml_data.db");

/**
 * Garante que o diretório data existe
 */
function ensureDataDirectory(): void {
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

/**
 * Inicializa o banco de dados e cria tabelas se não existirem
 */
export function initializeDatabase(): Database.Database {
  ensureDataDirectory();

  const db = new Database(DB_PATH);

  // Tabela: market_data - Dados históricos de mercado
  db.exec(`
    CREATE TABLE IF NOT EXISTS market_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      pair TEXT NOT NULL,
      spot_price REAL NOT NULL,
      iv_call REAL NOT NULL,
      iv_put REAL NOT NULL,
      iv_skew REAL NOT NULL,
      volume_24h REAL,
      funding_rate REAL,
      price_range_7d REAL,
      price_range_30d REAL,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    CREATE INDEX IF NOT EXISTS idx_market_data_timestamp ON market_data(timestamp);
    CREATE INDEX IF NOT EXISTS idx_market_data_pair ON market_data(pair);
  `);

  // Tabela: box_executions - Execuções de boxes com resultados
  db.exec(`
    CREATE TABLE IF NOT EXISTS box_executions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      pair TEXT NOT NULL,
      expiry_days INTEGER NOT NULL,
      strike_low REAL NOT NULL,
      strike_high REAL NOT NULL,
      cost REAL NOT NULL,
      max_profit_expected REAL NOT NULL,
      actual_profit REAL,
      profit_percentage REAL,
      final_score REAL,
      market_data_id INTEGER,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      closed_at INTEGER,
      FOREIGN KEY (market_data_id) REFERENCES market_data(id)
    );

    CREATE INDEX IF NOT EXISTS idx_box_executions_timestamp ON box_executions(timestamp);
    CREATE INDEX IF NOT EXISTS idx_box_executions_pair ON box_executions(pair);
  `);

  // Tabela: ml_predictions - Predições feitas pelos modelos
  db.exec(`
    CREATE TABLE IF NOT EXISTS ml_predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      box_execution_id INTEGER,
      model_type TEXT NOT NULL,
      input_features TEXT NOT NULL,
      predicted_score REAL NOT NULL,
      predicted_best_expiry INTEGER,
      predicted_put_aggressiveness REAL,
      actual_score REAL,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      FOREIGN KEY (box_execution_id) REFERENCES box_executions(id)
    );

    CREATE INDEX IF NOT EXISTS idx_ml_predictions_timestamp ON ml_predictions(timestamp);
    CREATE INDEX IF NOT EXISTS idx_ml_predictions_model ON ml_predictions(model_type);
  `);

  return db;
}

/**
 * Obtém instância do banco de dados (singleton)
 */
let dbInstance: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    dbInstance = initializeDatabase();
  }
  return dbInstance;
}

