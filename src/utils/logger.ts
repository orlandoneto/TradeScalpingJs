/**
 * UTILIDADES DE LOG E FORMATAÇÃO
 * 
 * Funções para melhorar a apresentação dos logs no console.
 * Usa chalk para cores e cli-table3 para tabelas.
 */

import chalk from "chalk";
import Table from "cli-table3";

/**
 * Formata uma oportunidade de Box Spread em uma tabela bonita
 * 
 * @param strategyName - Nome da estratégia
 * @param pair - Par negociado
 * @param expiryDays - Dias até vencimento
 * @param result - Resultado da análise
 * @param decision - Decisão de execução
 */
export function displayOpportunityTable(
  strategyName: string,
  pair: string,
  expiryDays: number,
  result: any,
  decision: any
): void {
  const structure = result.structure;

  // Cria tabela principal
  // Usa caracteres compatíveis com Windows PowerShell
  const table = new Table({
    head: [
      chalk.cyan.bold("📦 OPORTUNIDADE ENCONTRADA"),
      decision.approved 
        ? chalk.green.bold("✅ APROVADO") 
        : chalk.yellow.bold("⏳ AGUARDANDO")
    ],
    chars: {
      'top': '═',
      'top-mid': '╤',
      'top-left': '╔',
      'top-right': '╗',
      'bottom': '═',
      'bottom-mid': '╧',
      'bottom-left': '╚',
      'bottom-right': '╝',
      'left': '║',
      'left-mid': '╟',
      'mid': '─',
      'mid-mid': '┼',
      'right': '║',
      'right-mid': '╢',
      'middle': '│'
    },
    style: {
      head: [],
      border: [],
    },
    colWidths: [35, 30],
  });

  // Adiciona informações básicas
  table.push(
    [chalk.white("Estratégia"), chalk.yellow(strategyName.toUpperCase())],
    [chalk.white("Par"), chalk.bold(pair)],
    [chalk.white("Vencimento"), chalk.yellow(`${expiryDays} dias`)],
    [chalk.white("Score"), formatScore(result.score)],
    ["", ""]
  );

  // Adiciona informações específicas do Box Spread
  if (strategyName === "boxSpread") {
    table.push(
      [
        chalk.gray("Strikes"),
        chalk.bold.white(`${structure.strikes[0]} - ${structure.strikes[1]}`)
      ],
      [
        chalk.gray("Custo"),
        chalk.green(`$${structure.cost.toFixed(2)}`)
      ],
      [
        chalk.gray("Lucro Máximo"),
        chalk.green.bold(`$${structure.maxProfit.toFixed(2)}`)
      ],
      [
        chalk.gray("Retorno Anualizado"),
        chalk.green.bold(`${structure.annualizedReturn.toFixed(2)}%`)
      ],
      [chalk.gray("─".repeat(30)), chalk.gray("─".repeat(25))]
    );
  }

  // Adiciona status e motivo
  const statusColor = decision.approved ? chalk.green : chalk.yellow;
  const statusText = decision.approved ? "✅ APROVADO" : "⏳ AGUARDANDO CONFIRMAÇÃO";
  
  table.push(
    [chalk.gray.bold("Status"), statusColor.bold(statusText)],
    [chalk.gray("Motivo"), chalk.white(decision.reason)]
  );

  console.log("\n");
  console.log(table.toString());
  console.log(chalk.gray("─".repeat(65)));
}

/**
 * Formata o score com cores baseado no valor
 * 
 * @param score - Score de 0-100
 * @returns Score formatado com cor
 */
function formatScore(score: number): string {
  if (score >= 80) {
    return chalk.green.bold(score.toFixed(2));
  } else if (score >= 70) {
    return chalk.yellow.bold(score.toFixed(2));
  } else {
    return chalk.red(score.toFixed(2));
  }
}

/**
 * Formata um cabeçalho de seção
 * 
 * @param text - Texto do cabeçalho
 */
export function displaySectionHeader(text: string): void {
  console.log("\n");
  console.log(chalk.cyan.bold("═".repeat(60)));
  console.log(chalk.cyan.bold(`  ${text}`));
  console.log(chalk.cyan.bold("═".repeat(60)));
}

/**
 * Formata uma linha de informação com label e valor
 * 
 * @param label - Label da informação
 * @param value - Valor
 * @param color - Cor do valor (opcional)
 */
export function displayInfoLine(label: string, value: string | number, color: "green" | "yellow" | "red" | "white" | "cyan" = "white"): void {
  const colorFn = {
    green: chalk.green,
    yellow: chalk.yellow,
    red: chalk.red,
    white: chalk.white,
    cyan: chalk.cyan,
  }[color];

  console.log(`${chalk.white(label)}: ${colorFn.bold(String(value))}`);
}

/**
 * Formata uma mensagem de sucesso
 * 
 * @param message - Mensagem
 */
export function displaySuccess(message: string): void {
  console.log(chalk.green.bold(`✅ ${message}`));
}

/**
 * Formata uma mensagem de erro
 * 
 * @param message - Mensagem
 */
export function displayError(message: string): void {
  console.log(chalk.red.bold(`❌ ${message}`));
}

/**
 * Formata uma mensagem de aviso
 * 
 * @param message - Mensagem
 */
export function displayWarning(message: string): void {
  console.log(chalk.yellow.bold(`⚠️  ${message}`));
}

/**
 * Formata uma mensagem informativa
 * 
 * @param message - Mensagem
 */
export function displayInfo(message: string): void {
  console.log(chalk.blue(`ℹ️  ${message}`));
}

