/**
 * TIPOS DE MERCADO E OPÇÕES
 * 
 * Define as estruturas de dados fundamentais para opções e estratégias.
 * Esses tipos são compartilhados entre todas as estratégias.
 */

/**
 * Representa uma perna (leg) de uma opção
 * Uma estratégia pode ter múltiplas pernas combinadas
 */
export interface OptionLeg {
  /** Tipo da opção: CALL (compra) ou PUT (venda) */
  type: "CALL" | "PUT";
  /** Posição: LONG (comprado) ou SHORT (vendido) */
  side: "LONG" | "SHORT";
  /** Preço de exercício (strike price) */
  strike: number;
  /** Preço atual da opção no mercado */
  price: number;
}

/**
 * Estrutura completa de um Box Spread
 * Box Spread é uma estratégia sem risco direcional que busca lucro fixo
 */
export interface BoxStructure {
  /** Par negociado (ex: BTC, ETH) */
  pair: string;
  /** Dias até o vencimento */
  expiryDays: number;
  /** Strikes do box: [strike_inferior, strike_superior] */
  strikes: [number, number];
  /** Array com as 4 pernas do box */
  legs: OptionLeg[];
  /** Custo líquido total para montar o box (debit) */
  cost: number;
  /** Lucro máximo garantido no vencimento */
  maxProfit: number;
  /** Retorno anualizado percentual */
  annualizedReturn: number;
}

/**
 * Dados de mercado para uma opção específica
 * Usado para buscar preços e volatilidade implícita
 */
export interface MarketOptionData {
  /** Preço spot do ativo subjacente */
  spot: number;
  /** Volatilidade implícita média das CALLs */
  ivCall: number;
  /** Volatilidade implícita média das PUTs */
  ivPut: number;
  /** Array com preços de strikes disponíveis */
  strikes: Array<{
    strike: number;
    call: number;  // Preço da CALL nesse strike
    put: number;   // Preço da PUT nesse strike
  }>;
}
