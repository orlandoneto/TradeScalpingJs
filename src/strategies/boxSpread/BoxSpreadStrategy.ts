/**
 * ESTRATÉGIA BOX SPREAD
 * 
 * Implementação completa da estratégia Box Spread isolada.
 * Esta classe implementa a interface IStrategy e contém toda a lógica
 * específica do Box Spread: scanning, cálculo, score e decisão.
 * 
 * ISOLAMENTO:
 * - Toda a lógica do Box Spread está aqui
 * - Não depende de outras estratégias
 * - Pode ser facilmente testada e mantida separadamente
 */

import { IStrategy, StrategyResult, StrategyDecision } from "../base/IStrategy";
import { scanBoxSpread } from "./scanner";
import { BoxSpreadStructure, BoxSpreadResult } from "./types";
import { CONFIG } from "../../config/env";
import { getBoxSpreadAIModel } from "./aiModel";
import { validateSafetyRules } from "./safetyRules";

/**
 * Classe principal da estratégia Box Spread
 * Implementa IStrategy para integração com o sistema
 */
export class BoxSpreadStrategy implements IStrategy {
  // Nome único da estratégia
  readonly name = "boxSpread";
  
  // Descrição da estratégia
  readonly description = "Box Spread - Estratégia sem risco direcional que busca lucro fixo através de arbitragem de preços de opções";

  /**
   * Escaneia o mercado procurando oportunidades de Box Spread
   * 
   * @param pair - Par negociado (BTC, ETH, etc)
   * @param expiryDays - Dias até o vencimento
   * @returns Array de resultados encontrados
   */
  async scan(pair: string, expiryDays: number): Promise<StrategyResult<BoxSpreadStructure>[]> {
    // Chama o scanner específico do Box Spread
    // Agora é async porque pode buscar dados da Bybit
    const boxResults = await scanBoxSpread(pair, expiryDays);

    // Converte os resultados para o formato StrategyResult genérico
    // Isso permite que o sistema trabalhe com qualquer estratégia de forma uniforme
    return boxResults.map((result: BoxSpreadResult) => ({
      structure: result.box,
      score: result.score,
      metadata: {
        marketData: result.marketData,
        // Outros metadados específicos do box podem ser adicionados aqui
      },
    }));
  }

  /**
   * Avalia se uma oportunidade de Box Spread vale a pena ser executada
   * 
   * IMPORTANTE: Valida regras fixas de segurança ANTES de qualquer outro filtro.
   * Se QUALQUER regra de segurança falhar, a operação é BLOQUEADA.
   * 
   * @param result - Resultado da análise da estratégia
   * @returns Decisão de execução ou null se não aprovada
   */
  decide(result: StrategyResult<BoxSpreadStructure>): StrategyDecision | null {
    const box = result.structure;

    // ============================================
    // VALIDAÇÃO 1: REGRAS FIXAS DE SEGURANÇA
    // ============================================
    // ESSAS REGRAS SALVAM SEU CAPITAL - VALIDAÇÃO PRIORITÁRIA
    // Se qualquer regra falhar, BLOQUEIA imediatamente.
    const spotPrice = result.metadata?.marketData?.spot;
    if (spotPrice) {
      const safetyCheck = validateSafetyRules(box, spotPrice);
      if (!safetyCheck.passed) {
        return {
          approved: false,
          reason: `REGRAS DE SEGURANÇA: ${safetyCheck.reason}`,
          suggestion: result,
        };
      }
    }

    // ============================================
    // FILTRO 2: Score mínimo
    // ============================================
    // Apenas boxes com score >= minScoreToTrade são considerados
    if (result.score < CONFIG.minScoreToTrade) {
      return null; // Rejeita oportunidades de baixa qualidade
    }

    // ============================================
    // FILTRO 3: Capital por posição
    // ============================================
    // Verifica se o custo não excede o percentual máximo permitido por box
    const maxCapital = CONFIG.capitalTotal * CONFIG.maxCapitalPerBoxPct;
    
    if (box.cost > maxCapital) {
      return {
        approved: false,
        reason: `Custo (${box.cost.toFixed(2)}) excede capital máximo permitido por box (${maxCapital.toFixed(2)} = ${(CONFIG.maxCapitalPerBoxPct * 100).toFixed(1)}% do capital)`,
        suggestion: result,
      };
    }

    // ============================================
    // TODOS OS FILTROS PASSARAM
    // ============================================
    // Se passou em todas as validações, retorna decisão positiva
    // approved=true permite execução automática (se CONFIG.execution.autoExecute=true)
    return {
      approved: true, // Aprovado para execução (se auto-execute estiver habilitado)
      reason: "Todas as regras de segurança passaram - Pronto para execução",
      suggestion: result,
      executionData: {
        // Dados necessários para executar a ordem
        pair: box.pair,
        expiryDays: box.expiryDays,
        legs: box.legs,
        expectedCost: box.cost,
        expectedProfit: box.maxProfit,
      },
    };
  }

  /**
   * Obtém o modelo de IA específico do Box Spread
   * 
   * @returns Instância do modelo de IA ou null se não disponível
   */
  getAIModel(): any {
    return getBoxSpreadAIModel();
  }
}

