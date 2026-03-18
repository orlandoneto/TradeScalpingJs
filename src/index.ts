/**
 * PONTO DE ENTRADA PRINCIPAL DO BOT
 * 
 * Orquestra todo o sistema:
 * 1. Inicializa o registro de estratégias
 * 2. Para cada par e vencimento configurado
 * 3. Para cada estratégia ativa
 * 4. Escaneia oportunidades
 * 5. Avalia decisões
 * 6. Exibe resultados para confirmação manual
 * 
 * ARQUITETURA ESCALÁVEL:
 * - Suporta múltiplas estratégias simultaneamente
 * - Cada estratégia é completamente isolada
 * - Fácil adicionar novas estratégias sem modificar código existente
 */

import { CONFIG, ENVIRONMENT } from "./config/env";
import {
  initializeStrategies,
  getActiveStrategies,
} from "./strategies/strategyRegistry";
import { ExecutionManager } from "./execution/ExecutionManager";
import { displayOpportunityTable, displaySectionHeader, displayInfoLine, displaySuccess } from "./utils/logger";
import chalk from "chalk";

/**
 * Executa o scanner para todas as estratégias ativas
 */
async function runScanning(): Promise<void> {
  console.log("\n");
  displaySectionHeader("🚀 SCANNER DE OPORTUNIDADES");

  // 1. Inicializa serviços de execução
  let executionManager: ExecutionManager | null = null;
  try {
    executionManager = new ExecutionManager();
  } catch (error) {
    console.warn(chalk.yellow("⚠️  Execução de ordens não disponível (continuando em modo scan)"));
  }

  // 2. Inicializa o registro de estratégias
  initializeStrategies();

  // 3. Obtém as estratégias ativas (conforme CONFIG.activeStrategies)
  const activeStrategies = getActiveStrategies(CONFIG.activeStrategies);

  if (activeStrategies.length === 0) {
    console.warn(chalk.yellow("⚠️  Nenhuma estratégia ativa encontrada!"));
    return;
  }

  displayInfoLine("Estratégias ativas", activeStrategies.map((s) => s.name).join(", "), "cyan");
  console.log("\n");

  // 3. Itera sobre todos os pares configurados
  for (const pair of CONFIG.targetPairs) {
    displaySectionHeader(`🔍 Analisando par: ${pair}`);

    // 4. Itera sobre todos os vencimentos configurados
    for (const expiryDays of CONFIG.expiriesDays) {
      console.log(chalk.cyan(`\n📅 Vencimento: ${chalk.bold(expiryDays)} dias`));

      // 5. Para cada estratégia ativa, escaneia oportunidades
      for (const strategy of activeStrategies) {
        try {
          // Escaneia o mercado usando esta estratégia
          const results = await strategy.scan(pair, expiryDays);

          // Para cada resultado encontrado, avalia a decisão
          for (const result of results) {
            const decision = strategy.decide(result);

            // Se a estratégia aprovou (ou sugeriu), exibe o resultado
            // Em modo TEST: mostra apenas oportunidades aprovadas (approved=true)
            // Em modo PRODUCTION: mostra todas as decisões (incluindo aguardando confirmação)
            if (decision) {
              const shouldDisplay = ENVIRONMENT === "production" || decision.approved;
              
              if (shouldDisplay) {
                displayOpportunityTable(strategy.name, pair, expiryDays, result, decision);

                // Se auto-execute está habilitado e a decisão foi aprovada, executa
                if (executionManager && CONFIG.execution.autoExecute && decision.approved) {
                  await executionManager.executeDecision(decision);
                }
              }
            }
          }
        } catch (error) {
          console.error(
            `❌ Erro ao executar estratégia ${strategy.name} para ${pair} (${expiryDays}d):`,
            error
          );
        }
      }
    }
  }

  console.log("\n");
  displaySuccess("Scan completo!");
  console.log("\n");
}


// Executa o scanner
runScanning().catch((error) => {
  console.error("❌ Erro fatal:", error);
  process.exit(1);
});
