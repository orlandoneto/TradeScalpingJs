/**
 * SERVIÇO DE AUTO-ROLL
 * 
 * Renova automaticamente posições próximas do vencimento.
 * Fecha a posição antiga e abre uma nova com o mesmo par e strikes.
 * 
 * CONFIGURÁVEL:
 * - Horas antes do vencimento para fazer roll
 * - Vencimento alvo para nova posição
 * - Se deve fazer roll para mesmo ou diferente vencimento
 */

import { PositionManager, ActivePosition } from "./PositionManager";
import { BybitExecutionService } from "./bybit/BybitExecutionService";
import { BoxSpreadStructure } from "../strategies/boxSpread/types";
import { CONFIG } from "../config/env";

/**
 * Configurações de auto-roll
 */
export interface AutoRollConfig {
  /** Horas antes do vencimento para fazer roll (padrão: 24h) */
  hoursBeforeExpiry: number;
  /** Vencimento alvo para nova posição (em dias, padrão: mesmo que original) */
  targetExpiryDays?: number;
  /** Se deve manter os mesmos strikes (true) ou procurar novos (false) */
  keepSameStrikes: boolean;
  /** Se habilitado */
  enabled: boolean;
}

/**
 * Resultado de um auto-roll
 */
export interface AutoRollResult {
  /** Se o roll foi bem-sucedido */
  success: boolean;
  /** ID da posição original */
  originalPositionId: string;
  /** ID da nova posição (se criada) */
  newPositionId?: string;
  /** Mensagem de erro se falhou */
  error?: string;
}

/**
 * Serviço que gerencia auto-roll de posições
 */
export class AutoRollService {
  private positionManager: PositionManager;
  private executionService: BybitExecutionService;
  private config: AutoRollConfig;

  constructor(
    positionManager: PositionManager,
    executionService: BybitExecutionService,
    config?: Partial<AutoRollConfig>
  ) {
    this.positionManager = positionManager;
    this.executionService = executionService;
    this.config = {
      hoursBeforeExpiry: config?.hoursBeforeExpiry || 24,
      targetExpiryDays: config?.targetExpiryDays,
      keepSameStrikes: config?.keepSameStrikes !== false,
      enabled: config?.enabled !== false,
    };
  }

  /**
   * Verifica e faz roll de posições próximas do vencimento
   * 
   * @returns Array de resultados de roll
   */
  async checkAndRollPositions(): Promise<AutoRollResult[]> {
    if (!this.config.enabled) {
      return [];
    }

    const positionsToRoll = this.positionManager.getPositionsNearExpiry(
      this.config.hoursBeforeExpiry
    );

    if (positionsToRoll.length === 0) {
      return [];
    }

    console.log(`🔄 Verificando ${positionsToRoll.length} posições para auto-roll...`);

    const results: AutoRollResult[] = [];

    for (const position of positionsToRoll) {
      try {
        const result = await this.rollPosition(position);
        results.push(result);

        if (result.success) {
          console.log(`✅ Auto-roll bem-sucedido: ${position.id} -> ${result.newPositionId}`);
        } else {
          console.error(`❌ Falha no auto-roll: ${position.id} - ${result.error}`);
        }
      } catch (error: any) {
        results.push({
          success: false,
          originalPositionId: position.id,
          error: error.message || "Erro desconhecido",
        });
      }
    }

    return results;
  }

  /**
   * Faz roll de uma posição específica
   * 
   * @param position - Posição a ser renovada
   * @returns Resultado do roll
   */
  private async rollPosition(position: ActivePosition): Promise<AutoRollResult> {
    console.log(`🔄 Fazendo roll da posição: ${position.id}`);

    // 1. Fecha a posição antiga
    const closeResult = await this.positionManager.closePosition(position.id);
    if (!closeResult.success) {
      return {
        success: false,
        originalPositionId: position.id,
        error: `Falha ao fechar posição: ${closeResult.error}`,
      };
    }

    // 2. Cria nova estrutura do box para roll
    const newExpiryDays = this.config.targetExpiryDays || position.box.expiryDays;
    const newBox: BoxSpreadStructure = {
      ...position.box,
      expiryDays: newExpiryDays,
      // Mantém os mesmos strikes se configurado
      // Em produção, você pode querer procurar novos strikes melhores
    };

    // 3. Executa a nova posição
    const executionResult = await this.executionService.executeBoxSpread(newBox);
    if (!executionResult.success) {
      return {
        success: false,
        originalPositionId: position.id,
        error: `Falha ao abrir nova posição: ${executionResult.error}`,
      };
    }

    // 4. Adiciona nova posição ao gerenciador
    const newPositionId = this.positionManager.addPosition(newBox, executionResult);

    // 5. Marca posição antiga como feita roll
    this.positionManager.markAsRolled(position.id, newPositionId);

    return {
      success: true,
      originalPositionId: position.id,
      newPositionId,
    };
  }

  /**
   * Atualiza configurações de auto-roll
   * 
   * @param config - Novas configurações (parciais)
   */
  updateConfig(config: Partial<AutoRollConfig>): void {
    this.config = {
      ...this.config,
      ...config,
    };
  }

  /**
   * Habilita ou desabilita auto-roll
   * 
   * @param enabled - Se deve estar habilitado
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
  }
}

