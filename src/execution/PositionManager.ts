/**
 * GERENCIADOR DE POSIÇÕES
 * 
 * Mantém controle de todas as posições abertas (Box Spreads ativos).
 * Permite rastreamento, fechamento e auto-roll de posições.
 */

import { BoxSpreadStructure } from "../strategies/boxSpread/types";
import { BybitExecutionService, OrderExecutionResult } from "./bybit/BybitExecutionService";

/**
 * Representa uma posição aberta de Box Spread
 */
export interface ActivePosition {
  /** ID único da posição */
  id: string;
  /** Estrutura do Box Spread */
  box: BoxSpreadStructure;
  /** IDs das ordens na Bybit */
  orderIds: string[];
  /** Timestamp de abertura */
  openedAt: number;
  /** Timestamp de vencimento (milissegundos) */
  expiresAt: number;
  /** Custo real da execução */
  actualCost: number;
  /** Lucro esperado */
  expectedProfit: number;
  /** Status da posição */
  status: "open" | "closing" | "closed" | "expired" | "rolled";
  /** ID da posição para a qual foi feito roll (se aplicável) */
  rolledTo?: string;
}

/**
 * Gerenciador de posições ativas
 */
export class PositionManager {
  private positions: Map<string, ActivePosition> = new Map();
  private executionService: BybitExecutionService;

  constructor(executionService: BybitExecutionService) {
    this.executionService = executionService;
  }

  /**
   * Adiciona uma nova posição aberta
   * 
   * @param box - Estrutura do Box Spread
   * @param executionResult - Resultado da execução
   * @returns ID da posição criada
   */
  addPosition(
    box: BoxSpreadStructure,
    executionResult: OrderExecutionResult
  ): string {
    const positionId = this.generatePositionId(box);
    const now = Date.now();
    const expiryMs = box.expiryDays * 24 * 60 * 60 * 1000;

    const position: ActivePosition = {
      id: positionId,
      box,
      orderIds: executionResult.orderIds || [],
      openedAt: now,
      expiresAt: now + expiryMs,
      actualCost: executionResult.actualCost || box.cost,
      expectedProfit: box.maxProfit,
      status: "open",
    };

    this.positions.set(positionId, position);
    console.log(`📌 Posição adicionada: ${positionId} (${box.pair} ${box.strikes[0]}-${box.strikes[1]})`);

    return positionId;
  }

  /**
   * Obtém todas as posições abertas
   * 
   * @returns Array de posições abertas
   */
  getOpenPositions(): ActivePosition[] {
    return Array.from(this.positions.values()).filter(
      (p) => p.status === "open"
    );
  }

  /**
   * Obtém uma posição pelo ID
   * 
   * @param positionId - ID da posição
   * @returns Posição ou null se não encontrada
   */
  getPosition(positionId: string): ActivePosition | null {
    return this.positions.get(positionId) || null;
  }

  /**
   * Fecha uma posição (executa ordens inversas)
   * 
   * @param positionId - ID da posição
   * @returns Resultado do fechamento
   */
  async closePosition(positionId: string): Promise<OrderExecutionResult> {
    const position = this.positions.get(positionId);
    if (!position) {
      return {
        success: false,
        orderIds: [],
        error: `Posição ${positionId} não encontrada`,
      };
    }

    if (position.status !== "open") {
      return {
        success: false,
        orderIds: [],
        error: `Posição ${positionId} não está aberta (status: ${position.status})`,
      };
    }

    position.status = "closing";

    try {
      const result = await this.executionService.closeBoxSpread(
        position.box,
        position.orderIds
      );

      if (result.success) {
        position.status = "closed";
        console.log(`✅ Posição fechada: ${positionId}`);
      } else {
        position.status = "open"; // Reverte status se falhou
      }

      return result;
    } catch (error: any) {
      position.status = "open"; // Reverte status se falhou
      return {
        success: false,
        orderIds: [],
        error: error.message || "Erro ao fechar posição",
      };
    }
  }

  /**
   * Verifica posições expiradas
   * 
   * @returns Array de IDs de posições expiradas
   */
  getExpiredPositions(): string[] {
    const now = Date.now();
    const expired: string[] = [];

    this.positions.forEach((position, id) => {
      if (position.status === "open" && position.expiresAt <= now) {
        position.status = "expired";
        expired.push(id);
      }
    });

    return expired;
  }

  /**
   * Marca uma posição como feita roll para outra
   * 
   * @param fromPositionId - ID da posição original
   * @param toPositionId - ID da nova posição
   */
  markAsRolled(fromPositionId: string, toPositionId: string): void {
    const position = this.positions.get(fromPositionId);
    if (position) {
      position.status = "rolled";
      position.rolledTo = toPositionId;
    }
  }

  /**
   * Obtém posições próximas do vencimento (úteis para auto-roll)
   * 
   * @param hoursBeforeExpiry - Horas antes do vencimento para considerar
   * @returns Array de posições próximas do vencimento
   */
  getPositionsNearExpiry(hoursBeforeExpiry: number = 24): ActivePosition[] {
    const now = Date.now();
    const threshold = hoursBeforeExpiry * 60 * 60 * 1000;

    return this.getOpenPositions().filter(
      (position) => position.expiresAt - now <= threshold
    );
  }

  /**
   * Gera um ID único para uma posição
   * 
   * @param box - Estrutura do Box Spread
   * @returns ID único
   */
  private generatePositionId(box: BoxSpreadStructure): string {
    const timestamp = Date.now();
    return `${box.pair}-${box.strikes[0]}-${box.strikes[1]}-${box.expiryDays}d-${timestamp}`;
  }
}

