/**
 * SERVIÇO DE MERCADO BYBIT
 * 
 * Integração com a API da Bybit para buscar dados reais de opções.
 * Modo SOMENTE LEITURA - não envia ordens, apenas consulta dados públicos.
 * 
 * ENDPOINTS UTILIZADOS:
 * - GET /v5/market/tickers (preço spot)
 * - GET /v5/public/instruments-info (instrumentos de opções)
 * 
 * DOCUMENTAÇÃO: https://bybit-exchange.github.io/docs/v5/
 */

import { RestClientV5 } from "bybit-api";
import { BYBIT_CONFIG } from "../../config/env";
import { MarketOptionData } from "../../types/market";

/**
 * Classe que encapsula a comunicação com a API da Bybit
 * Foco em dados de opções (Options)
 */
export class BybitMarketService {
  private restClient: RestClientV5;

  constructor() {
    // Cria cliente REST da Bybit
    // Para dados públicos (somente leitura), não precisa de API key
    this.restClient = new RestClientV5({
      key: BYBIT_CONFIG.apiKey || undefined,
      secret: BYBIT_CONFIG.apiSecret || undefined,
      testnet: BYBIT_CONFIG.testnet,
      baseUrl: BYBIT_CONFIG.baseUrl,
    });
  }

  /**
   * Busca o preço spot atual de um par
   * 
   * @param pair - Par negociado (BTC, ETH, etc)
   * @returns Preço spot atual
   */
  async getSpotPrice(pair: string): Promise<number> {
    try {
      // Converte par para formato da Bybit (ex: "BTC" -> "BTCUSDT")
      const symbol = `${pair}USDT`;

      // Busca ticker do spot
      const response = await this.restClient.getTickers({
        category: "spot",
        symbol: symbol,
      });

      if (response.retCode !== 0) {
        throw new Error(`Bybit API error: ${response.retMsg}`);
      }

      if (!response.result.list || response.result.list.length === 0) {
        throw new Error(`No ticker found for ${symbol}`);
      }

      const lastPrice = parseFloat(response.result.list[0].lastPrice);
      return lastPrice;
    } catch (error) {
      console.error(`Erro ao buscar spot price para ${pair}:`, error);
      throw error;
    }
  }

  /**
   * Busca todas as opções disponíveis para um par e vencimento específico
   * 
   * @param pair - Par negociado (BTC, ETH, etc)
   * @param expiryDays - Dias até o vencimento (aproxima para vencimento mais próximo)
   * @returns Dados de mercado formatados no formato esperado pelo sistema
   */
  async getOptionPrices(
    pair: string,
    expiryDays: number
  ): Promise<MarketOptionData> {
    try {
      // 1. Busca preço spot
      const spot = await this.getSpotPrice(pair);

      // 2. Calcula timestamp do vencimento aproximado
      // Vencimento = agora + expiryDays
      const expiryTimestamp = Date.now() + expiryDays * 24 * 60 * 60 * 1000;

      // 3. Busca instrumentos de opções
      // A Bybit usa formato de símbolo como: BTC-29DEC23-60000-C
      // Onde: BTC = base, 29DEC23 = vencimento, 60000 = strike, C = Call (P = Put)
      
      // Busca todos os instrumentos de opções para o par
      const instrumentsResponse = await this.restClient.getInstrumentsInfo({
        category: "option",
        baseCoin: pair, // BTC ou ETH
      });

      if (instrumentsResponse.retCode !== 0) {
        throw new Error(`Bybit API error: ${instrumentsResponse.retMsg}`);
      }

      const allOptions = instrumentsResponse.result.list || [];

      // 4. Filtra opções próximas ao vencimento desejado
      // Encontra o vencimento mais próximo ao expiryDays especificado
      const targetExpiry = this.findClosestExpiry(allOptions, expiryTimestamp);

      // 5. Filtra opções deste vencimento
      const optionsForExpiry = allOptions.filter((opt: any) =>
        opt.symbol && opt.symbol.includes(targetExpiry)
      );

      // 6. Agrupa por strike e calcula médias de IV
      // Extrai strike e tipo (Call/Put) do símbolo: BTC-29DEC23-60000-C -> strike: 60000, tipo: C
      const strikeMap = new Map<number, { call: any | null; put: any | null }>();

      for (const opt of optionsForExpiry) {
        // Parse do símbolo: BTC-29DEC23-60000-C
        const parts = opt.symbol?.split("-");
        if (!parts || parts.length < 4) continue;

        const strike = parseFloat(parts[2]); // Strike está na terceira posição
        const optionType = parts[3]; // C = Call, P = Put

        if (isNaN(strike)) continue;

        if (!strikeMap.has(strike)) {
          strikeMap.set(strike, { call: null, put: null });
        }

        const strikeData = strikeMap.get(strike)!;
        if (optionType === "C") {
          strikeData.call = opt;
        } else if (optionType === "P") {
          strikeData.put = opt;
        }
      }

      // 7. Busca preços atuais das opções (tickers)
      // Precisa buscar tickers para obter bid/ask/last price
      const tickersResponse = await this.restClient.getTickers({
        category: "option",
        baseCoin: pair,
      });

      const tickers = new Map<string, any>();
      if (tickersResponse.retCode === 0 && tickersResponse.result.list) {
        for (const ticker of tickersResponse.result.list) {
          tickers.set(ticker.symbol, ticker);
        }
      }

      // 8. Converte para formato esperado pelo sistema
      const strikes: Array<{ strike: number; call: number; put: number }> = [];
      let totalIvCall = 0;
      let totalIvPut = 0;
      let countCall = 0;
      let countPut = 0;

      for (const [strike, data] of Array.from(strikeMap.entries()).sort(
        (a, b) => a[0] - b[0]
      )) {
        // Busca ticker para obter preços
        let callPrice: number | null = null;
        let putPrice: number | null = null;
        let callIv: number | null = null;
        let putIv: number | null = null;

        if (data.call) {
          const callTicker = tickers.get(data.call.symbol);
          if (callTicker) {
            callPrice = this.getOptionPriceFromTicker(callTicker);
            if (callTicker.iv) {
              callIv = parseFloat(callTicker.iv);
            }
          }
        }

        if (data.put) {
          const putTicker = tickers.get(data.put.symbol);
          if (putTicker) {
            putPrice = this.getOptionPriceFromTicker(putTicker);
            if (putTicker.iv) {
              putIv = parseFloat(putTicker.iv);
            }
          }
        }

        if (callPrice !== null && putPrice !== null) {
          strikes.push({
            strike,
            call: callPrice,
            put: putPrice,
          });

          // Acumula IV para cálculo da média
          if (callIv !== null) {
            totalIvCall += callIv;
            countCall++;
          }
          if (putIv !== null) {
            totalIvPut += putIv;
            countPut++;
          }
        }
      }

      // 8. Calcula IV média
      const ivCall = countCall > 0 ? totalIvCall / countCall : 0.5; // Default 50% se não houver
      const ivPut = countPut > 0 ? totalIvPut / countPut : 0.5;

      return {
        spot,
        ivCall,
        ivPut,
        strikes,
      };
    } catch (error) {
      console.error(
        `Erro ao buscar preços de opções para ${pair} (${expiryDays}d):`,
        error
      );
      throw error;
    }
  }

  /**
   * Extrai o preço de uma opção do ticker da Bybit
   * Usa mid price (bid+ask)/2 se disponível, senão último preço
   */
  private getOptionPriceFromTicker(ticker: any): number {
    if (ticker.bid1Price && ticker.ask1Price) {
      // Usa mid price (melhor estimativa do preço justo)
      const bid = parseFloat(ticker.bid1Price);
      const ask = parseFloat(ticker.ask1Price);
      return (bid + ask) / 2;
    } else if (ticker.lastPrice) {
      // Usa último preço se bid/ask não disponível
      return parseFloat(ticker.lastPrice);
    } else {
      throw new Error(`No price available for ticker ${ticker.symbol}`);
    }
  }

  /**
   * Encontra o vencimento mais próximo ao timestamp alvo
   * Analisa os símbolos das opções para extrair vencimentos
   */
  private findClosestExpiry(
    options: any[],
    targetTimestamp: number
  ): string {
    // Extrai vencimentos únicos dos símbolos
    // Formato: BTC-29DEC23-60000-C -> 29DEC23
    const expirySet = new Set<string>();

    for (const opt of options) {
      if (!opt.symbol) continue;
      const parts = opt.symbol.split("-");
      if (parts.length >= 2) {
        expirySet.add(parts[1]); // Parte do vencimento (ex: "29DEC23")
      }
    }

    const expiries = Array.from(expirySet);

    if (expiries.length === 0) {
      throw new Error("No expiries found in options");
    }

    // Converte vencimentos para timestamps e encontra o mais próximo
    let closestExpiry = expiries[0];
    let closestDiff = Infinity;

    for (const expiry of expiries) {
      const expiryDate = this.parseExpiryDate(expiry);
      const diff = Math.abs(expiryDate - targetTimestamp);

      if (diff < closestDiff) {
        closestDiff = diff;
        closestExpiry = expiry;
      }
    }

    return closestExpiry;
  }

  /**
   * Converte formato de vencimento da Bybit para timestamp
   * Formato: "29DEC23" -> timestamp
   */
  private parseExpiryDate(expiryStr: string): number {
    // Formato: DDMMMYY (ex: "29DEC23")
    const day = parseInt(expiryStr.substring(0, 2));
    const monthStr = expiryStr.substring(2, 5);
    const year = 2000 + parseInt(expiryStr.substring(5, 7));

    const months: { [key: string]: number } = {
      JAN: 0,
      FEB: 1,
      MAR: 2,
      APR: 3,
      MAY: 4,
      JUN: 5,
      JUL: 6,
      AUG: 7,
      SEP: 8,
      OCT: 9,
      NOV: 10,
      DEC: 11,
    };

    const month = months[monthStr.toUpperCase()];
    if (month === undefined) {
      throw new Error(`Invalid expiry format: ${expiryStr}`);
    }

    const date = new Date(year, month, day, 8, 0, 0, 0); // 8am UTC (horário típico de vencimento)
    return date.getTime();
  }
}

