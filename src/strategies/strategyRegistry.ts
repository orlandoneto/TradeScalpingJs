/**
 * REGISTRO DE ESTRATÉGIAS
 * 
 * Centraliza o registro e gerenciamento de todas as estratégias disponíveis.
 * Para adicionar uma nova estratégia, basta importá-la e registrá-la aqui.
 * 
 * PADRÃO DE DESIGN: Registry Pattern
 * - Facilita adicionar novas estratégias sem modificar código existente
 * - Permite ativar/desativar estratégias via configuração
 * - Isola cada estratégia completamente
 */

import { IStrategy } from "./base/IStrategy";
import { BoxSpreadStrategy } from "./boxSpread/BoxSpreadStrategy";

/**
 * Registro global de estratégias disponíveis
 * Chave: nome da estratégia, Valor: instância da estratégia
 */
const strategiesRegistry: Map<string, IStrategy> = new Map();

/**
 * Inicializa o registro de estratégias
 * Registra todas as estratégias disponíveis no sistema
 */
export function initializeStrategies(): void {
  // Registra a estratégia Box Spread
  const boxSpreadStrategy = new BoxSpreadStrategy();
  strategiesRegistry.set(boxSpreadStrategy.name, boxSpreadStrategy);

  // TODO: Registrar outras estratégias futuras aqui
  // Exemplo:
  // const ironCondorStrategy = new IronCondorStrategy();
  // strategiesRegistry.set(ironCondorStrategy.name, ironCondorStrategy);
}

/**
 * Obtém uma estratégia pelo nome
 * 
 * @param name - Nome da estratégia (ex: "boxSpread")
 * @returns Instância da estratégia ou undefined se não encontrada
 */
export function getStrategy(name: string): IStrategy | undefined {
  return strategiesRegistry.get(name);
}

/**
 * Obtém todas as estratégias registradas
 * 
 * @returns Array com todas as estratégias disponíveis
 */
export function getAllStrategies(): IStrategy[] {
  return Array.from(strategiesRegistry.values());
}

/**
 * Obtém estratégias ativas (conforme configuração)
 * 
 * @param activeNames - Array com nomes das estratégias ativas
 * @returns Array com as estratégias ativas
 */
export function getActiveStrategies(activeNames: string[]): IStrategy[] {
  return activeNames
    .map((name) => getStrategy(name))
    .filter((strategy): strategy is IStrategy => strategy !== undefined);
}

