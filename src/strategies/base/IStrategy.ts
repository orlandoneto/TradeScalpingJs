/**
 * INTERFACE BASE PARA ESTRATÉGIAS
 * 
 * Todas as estratégias do bot devem implementar esta interface.
 * Isso permite adicionar novas estratégias sem modificar o código existente.
 * 
 * EXEMPLO DE USO:
 * - Box Spread (atual)
 * - Iron Condor (futuro)
 * - Straddle/Strangle (futuro)
 * - Butterflies (futuro)
 */

/**
 * Resultado de uma análise de estratégia
 * Contém a estrutura da estratégia e o score calculado
 */
export interface StrategyResult<T = any> {
  /** Estrutura completa da estratégia montada */
  structure: T;
  /** Score matemático (0-100) que indica qualidade da oportunidade */
  score: number;
  /** Dados adicionais específicos da estratégia */
  metadata?: Record<string, any>;
}

/**
 * Decisão de execução retornada pela estratégia
 */
export interface StrategyDecision {
  /** Se a estratégia foi aprovada para execução */
  approved: boolean;
  /** Motivo da decisão */
  reason: string;
  /** Sugestão completa da estratégia (para confirmação manual) */
  suggestion: StrategyResult;
  /** Dados adicionais para execução */
  executionData?: Record<string, any>;
}

/**
 * Interface base que todas as estratégias devem implementar
 */
export interface IStrategy {
  /**
   * Nome único da estratégia (ex: "boxSpread", "ironCondor")
   */
  readonly name: string;

  /**
   * Descrição da estratégia
   */
  readonly description: string;

  /**
   * Escaneia o mercado para encontrar oportunidades desta estratégia
   * 
   * @param pair - Par negociado (BTC, ETH, etc)
   * @param expiryDays - Dias até o vencimento
   * @returns Array de resultados encontrados
   */
  scan(pair: string, expiryDays: number): Promise<StrategyResult[]>;

  /**
   * Avalia se uma oportunidade encontrada vale a pena ser executada
   * 
   * @param result - Resultado da análise da estratégia
   * @returns Decisão de execução (pode incluir confirmação manual)
   */
  decide(result: StrategyResult): StrategyDecision | null;

  /**
   * Obtém o modelo de IA específico desta estratégia (opcional)
   * Cada estratégia pode ter seu próprio modelo treinado
   * 
   * @returns Instância do modelo de IA ou null se não usar IA
   */
  getAIModel?(): any;
}

