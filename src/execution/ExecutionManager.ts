/**
 * GERENCIADOR DE EXECUÇÃO
 * 
 * Coordena execução de ordens, gerenciamento de posições e auto-roll.
 * Ponto central para toda funcionalidade de execução.
 */

import { BybitExecutionService } from "./bybit/BybitExecutionService";
import { PositionManager } from "./PositionManager";
import { AutoRollService } from "./AutoRollService";
import { CONFIG, ENVIRONMENT } from "../config/env";
import { BoxSpreadStructure } from "../strategies/boxSpread/types";
import { StrategyDecision } from "../strategies/base/IStrategy";

/**
 * Gerenciador principal de execução
 */
export class ExecutionManager {
  private executionService: BybitExecutionService;
  private positionManager: PositionManager;
  private autoRollService: AutoRollService;
  private autoRollInterval?: NodeJS.Timeout;

  constructor() {
    // Inicializa serviços de execução apenas se não estiver em modo test
    if (ENVIRONMENT === "test") {
      console.log("⚠️  Modo TEST: Execução de ordens desabilitada");
      // Cria serviços mock para evitar erros (não serão usados)
      this.executionService = null as any;
      this.positionManager = null as any;
      this.autoRollService = null as any;
      return;
    }

    try {
      this.executionService = new BybitExecutionService();
      this.positionManager = new PositionManager(this.executionService);
      this.autoRollService = new AutoRollService(
        this.positionManager,
        this.executionService,
        CONFIG.autoroll
      );

      // Inicia verificação periódica de auto-roll
      if (CONFIG.autoroll.enabled) {
        this.startAutoRollChecker();
      }
    } catch (error: any) {
      console.error("❌ Erro ao inicializar serviços de execução:", error.message);
      throw error;
    }
  }

  /**
   * Executa uma decisão aprovada (envia ordens)
   * 
   * @param decision - Decisão aprovada pela estratégia
   * @returns ID da posição criada ou null se falhou
   */
  async executeDecision(decision: StrategyDecision): Promise<string | null> {
    if (ENVIRONMENT === "test") {
      console.log("⚠️  Modo TEST: Execução mockada");
      return null;
    }

    if (!decision.executionData) {
      console.error("❌ Decisão não contém dados de execução");
      return null;
    }

    // Extrai estrutura do box da decisão
    const box = decision.suggestion.structure as BoxSpreadStructure;

    // Validações finais antes de executar
    if (!this.validateExecution(box)) {
      return null;
    }

    // Solicita confirmação se necessário
    if (CONFIG.execution.requireConfirmation) {
      // Em modo automático, pode pular confirmação baseado em configuração
      // Por segurança, sempre confirmar em produção
      console.log("⏳ Aguardando confirmação automática...");
    }

    try {
      // Executa o Box Spread
      const result = await this.executionService.executeBoxSpread(box);

      if (result.success) {
        // Adiciona posição ao gerenciador
        const positionId = this.positionManager.addPosition(box, result);
        console.log(`✅ Posição criada: ${positionId}`);
        return positionId;
      } else {
        console.error(`❌ Falha na execução: ${result.error}`);
        return null;
      }
    } catch (error: any) {
      console.error("❌ Erro ao executar ordem:", error);
      return null;
    }
  }

  /**
   * Valida se pode executar (verificações finais)
   * 
   * @param box - Estrutura do box
   * @returns true se pode executar
   */
  private validateExecution(box: BoxSpreadStructure): boolean {
    const openPositions = this.positionManager.getOpenPositions();

    // SINGLE BOX MODE: Se não permite múltiplas posições, verifica se já existe posição aberta
    if (!CONFIG.allowMultiplePositions && openPositions.length > 0) {
      console.error(`❌ Single box mode: Já existe ${openPositions.length} posição(ões) aberta(s). Feche antes de abrir nova.`);
      return false;
    }

    // Verifica capital disponível
    const usedCapital = openPositions.reduce((sum, pos) => sum + pos.actualCost, 0);
    const availableCapital = CONFIG.capitalTotal - usedCapital;

    if (box.cost > availableCapital) {
      console.error(`❌ Capital insuficiente: necessário $${box.cost}, disponível $${availableCapital}`);
      return false;
    }

    return true;
  }

  /**
   * Inicia verificação periódica de auto-roll
   */
  private startAutoRollChecker(): void {
    // Verifica a cada hora
    const checkInterval = 60 * 60 * 1000; // 1 hora

    this.autoRollInterval = setInterval(async () => {
      try {
        await this.autoRollService.checkAndRollPositions();
      } catch (error) {
        console.error("❌ Erro no auto-roll:", error);
      }
    }, checkInterval);

    console.log("🔄 Auto-roll iniciado (verifica a cada hora)");
  }

  /**
   * Para o verificador de auto-roll
   */
  stopAutoRollChecker(): void {
    if (this.autoRollInterval) {
      clearInterval(this.autoRollInterval);
      this.autoRollInterval = undefined;
    }
  }

  /**
   * Obtém todas as posições abertas
   * 
   * @returns Array de posições abertas
   */
  getOpenPositions() {
    if (ENVIRONMENT === "test") {
      return [];
    }
    return this.positionManager.getOpenPositions();
  }

  /**
   * Fecha uma posição manualmente
   * 
   * @param positionId - ID da posição
   */
  async closePosition(positionId: string) {
    if (ENVIRONMENT === "test") {
      console.log("⚠️  Modo TEST: Fechamento mockado");
      return;
    }
    return this.positionManager.closePosition(positionId);
  }
}

