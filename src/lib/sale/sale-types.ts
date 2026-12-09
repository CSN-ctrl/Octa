export type SaleCatalogItem = {
  type: string;
  subTypeId: number;
  key: string;
  name: string;
  priceUsdc: string;
  remaining: number;
  waveOpen: boolean;
  suggestedTokenId: string | null;
};