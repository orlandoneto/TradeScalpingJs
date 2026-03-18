/**
 * SERVIÇO DE EXECUÇÃO DE ORDENS BYBIT
 * 
 * Responsável por enviar ordens reais para a Bybit.
 * Executa Box Spreads (4 ordens simultâneas).
 * 
 * IMPORTANTE: Requer API key com permissões de trading.
 * ⚠️ Use apenas em produção após testes cuidadosos.
 */

import { RestClientV5 } from "bybit-api";
import { BYBIT_CONFIG, ENVIRONMENT } from "../../config/env";
import { BoxSpreadStructure } from "../../strategies/boxSpread/types";

/**
 * Resultado da execução de uma ordem
 */
export interface OrderExecutionResult {
  /** Se a execução foi bem-sucedida */
  success: boolean;
  /** ID da ordem (ou IDs se múltiplas ordens) */
  orderIds: string[];
  /** Mensagem de erro se falhou */
  error?: string;
  /** Custo real da execução */
  actualCost?: number;
}

/**
 * Serviço que executa ordens na Bybit
 */
export class BybitExecutionService {
  private restClient: RestClientV5;

  constructor() {
    // Cria cliente REST da Bybit com credenciais de trading
    if (!BYBIT_CONFIG.apiKey || !BYBIT_CONFIG.apiSecret) {
      throw new Error("API Key e Secret são obrigatórios para execução de ordens");
    }

    this.restClient = new RestClientV5({
      key: BYBIT_CONFIG.apiKey,
      secret: BYBIT_CONFIG.apiSecret,
      testnet: BYBIT_CONFIG.testnet,
      baseUrl: BYBIT_CONFIG.baseUrl,
    });
  }

  /**
   * Executa um Box Spread completo (4 ordens simultâneas)
   * 
   * Box Spread = Long CALL K1 + Short CALL K2 + Long PUT K2 + Short PUT K1
   * 
   * @param box - Estrutura do Box Spread a ser executado
   * @returns Resultado da execução com IDs das ordens
   */
  async executeBoxSpread(box: BoxSpreadStructure): Promise<OrderExecutionResult> {
    // ⚠️ PROTEÇÃO: Não executa em modo test
    if (ENVIRONMENT === "test") {
      return {
        success: false,
        orderIds: [],
        error: "Execução desabilitada em modo test",
      };
    }

    try {
      console.log(`🚀 Executando Box Spread: ${box.pair} ${box.strikes[0]}-${box.strikes[1]}`);
      console.log(`   Custo esperado: $${box.cost.toFixed(2)}`);
      console.log(`   Lucro esperado: $${box.maxProfit.toFixed(2)}`);

      // Busca o instrumento de opções para obter o symbol correto
      const expiryTimestamp = this.calculateExpiryTimestamp(box.expiryDays);
      const orders: any[] = [];
      const orderIds: string[] = [];

      // Executa as 4 ordens do box em paralelo (para melhor preenchimento)
      const orderPromises = box.legs.map((leg) => 
        this.placeOptionOrder(box.pair, leg, expiryTimestamp)
      );

      const orderResults = await Promise.allSettled(orderPromises);

      // Processa resultados
      let totalCost = 0;
      const symbols: string[] = [];
      for (let i = 0; i < orderResults.length; i++) {
        const result = orderResults[i];
        const leg = box.legs[i];

        if (result.status === "fulfilled" && result.value.orderId) {
          orderIds.push(result.value.orderId);
          symbols.push(result.value.symbol);
          // Calcula custo: LONG = +preço, SHORT = -preço
          const legCost = leg.side === "LONG" ? leg.price : -leg.price;
          totalCost += legCost;
        } else {
          // Se alguma ordem falhou, cancela as outras
          console.error(`❌ Erro ao executar ${leg.type} ${leg.side} ${leg.strike}:`, result.status === "rejected" ? result.reason : "Unknown error");
          
          // Cancela ordens já executadas
          await this.cancelOrders(orderIds, symbols);
          
          return {
            success: false,
            orderIds: [],
            error: `Falha ao executar ${leg.type} ${leg.side} ${leg.strike}`,
          };
        }
      }

      console.log(`✅ Box Spread executado com sucesso!`);
      console.log(`   Ordens: ${orderIds.join(", ")}`);
      console.log(`   Custo real: $${totalCost.toFixed(2)}`);

      return {
        success: true,
        orderIds,
        actualCost: totalCost,
      };

    } catch (error: any) {
      console.error("❌ Erro ao executar Box Spread:", error);
      return {
        success: false,
        orderIds: [],
        error: error.message || "Erro desconhecido",
      };
    }
  }

  /**
   * Envia uma ordem de opção individual
   * 
   * @param pair - Par negociado (BTC, ETH)
   * @param leg - Perna da estratégia (CALL/PUT, LONG/SHORT, strike, price)
   * @param expiryTimestamp - Timestamp do vencimento
   * @returns Resultado da ordem (orderId e symbol)
   */
  private async placeOptionOrder(
    pair: string,
    leg: { type: "CALL" | "PUT"; side: "LONG" | "SHORT"; strike: number; price: number },
    expiryTimestamp: number
  ): Promise<{ orderId: string; symbol: string }> {
    // Constrói o symbol da opção: BTC-31DEC24-60000-C
    // Formato da Bybit: {BASE}-{DDMMMYY}-{STRIKE}-{CALL/PUT}
    // Exemplo: BTC-31DEC24-60000-C
    const expiryDate = new Date(expiryTimestamp);
    const day = expiryDate.getDate().toString().padStart(2, "0");
    const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const month = monthNames[expiryDate.getMonth()];
    const year = expiryDate.getFullYear().toString().slice(-2);
    const expiryStr = `${day}${month}${year}`;
    
    const optionType = leg.type === "CALL" ? "C" : "P";
    const symbol = `${pair}-${expiryStr}-${leg.strike}-${optionType}`;

    // Determina side: Buy para LONG, Sell para SHORT
    const side = leg.side === "LONG" ? "Buy" : "Sell";

    // Envia ordem de mercado (Market Order) para melhor preenchimento
    // Em produção, você pode querer usar Limit Orders para melhor preço
    const response = await this.restClient.submitOrder({
      category: "option",
      symbol: symbol,
      side: side,
      orderType: "Market", // Pode ser "Limit" para preço específico
      qty: "0.01", // Quantidade padrão (ajustar conforme necessário)
      // price: leg.price.toString(), // Se usar Limit order
    });

    if (response.retCode !== 0) {
      throw new Error(`Erro na ordem: ${response.retMsg || "Unknown error"}`);
    }

    return {
      orderId: response.result.orderId || "",
      symbol: symbol,
    };
  }

  /**
   * Cancela múltiplas ordens
   * 
   * @param orderIds - IDs das ordens a cancelar (com symbols associados)
   */
  private async cancelOrders(orderIds: string[], symbols: string[]): Promise<void> {
    for (let i = 0; i < orderIds.length; i++) {
      try {
        await this.restClient.cancelOrder({
          category: "option",
          orderId: orderIds[i],
          symbol: symbols[i],
        });
      } catch (error) {
        console.error(`Erro ao cancelar ordem ${orderIds[i]}:`, error);
      }
    }
  }

  /**
   * Calcula o timestamp do vencimento baseado em dias
   * 
   * @param expiryDays - Dias até o vencimento
   * @returns Timestamp do vencimento
   */
  private calculateExpiryTimestamp(expiryDays: number): number {
    const now = Date.now();
    const expiryMs = expiryDays * 24 * 60 * 60 * 1000;
    return now + expiryMs;
  }

  /**
   * Fecha um Box Spread (executa ordens inversas)
   * 
   * @param box - Box Spread original a ser fechado
   * @returns Resultado do fechamento
   */
  async closeBoxSpread(box: BoxSpreadStructure, orderIds: string[]): Promise<OrderExecutionResult> {
    // Para fechar, invertemos todas as pernas:
    // Long -> Short, Short -> Long
    const invertedBox: BoxSpreadStructure = {
      ...box,
      legs: box.legs.map((leg) => ({
        ...leg,
        side: leg.side === "LONG" ? "SHORT" : "LONG",
      })),
    };

    return this.executeBoxSpread(invertedBox);
  }

  /**
   * Verifica status de uma ordem
   * TODO: Implementar usando endpoint correto da Bybit API
   * Por enquanto, retorna null (não implementado)
   * 
   * @param orderId - ID da ordem
   * @param symbol - Symbol da opção
   * @returns Status da ordem (null se não implementado)
   */
  async getOrderStatus(orderId: string, symbol: string): Promise<any> {
    // TODO: Implementar usando endpoint correto da API Bybit
    console.warn("getOrderStatus não implementado ainda");
    return null;
  }
}

