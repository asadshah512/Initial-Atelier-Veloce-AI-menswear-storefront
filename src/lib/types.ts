export type ProductCategory =
  | "Jackets"
  | "Shirts"
  | "Trousers"
  | "Ties"
  | "Belts"
  | "Loafers";

export type StoreFilterCategory =
  | "All"
  | "Jackets"
  | "Shirts"
  | "Trousers"
  | "Accessories";

export interface CompetitorPriceDTO {
  id: string;
  productId: string;
  competitorName: string;
  price: number;
  url: string | null;
  updatedAt: string;
}

export interface PriceLogDTO {
  id: string;
  productId: string;
  productName?: string;
  productSlug?: string;
  oldPrice: number;
  newPrice: number;
  competitorPrice: number | null;
  triggerType: string;
  reason: string;
  createdAt: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  subCategory: string;
  styleTag: string;
  color: string;
  fabric: string;
  imageUrl: string;
  costPrice: number;
  basePrice: number;
  currentPrice: number;
  maxPriceCap: number;
  minMarginPercent: number;
  stock: number;
  autoPricingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  competitorPrices: CompetitorPriceDTO[];
  priceLogs?: PriceLogDTO[];
}

export interface RecommendationResponse {
  recommendations: ProductDTO[];
  stylistNote: string;
  aiPowered: boolean;
  warning?: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  category: string;
  color: string;
  imageUrl: string;
  price: number;
  size: string;
  quantity: number;
  maxStock: number;
}

export interface RepriceItemResult {
  productId: string;
  name: string;
  slug: string;
  oldPrice: number;
  newPrice: number;
  lowestCompetitorPrice: number | null;
  changed: boolean;
  reason: string;
}

export interface RepriceRunResponse {
  processed: number;
  updated: number;
  skipped: number;
  triggerType: string;
  results: RepriceItemResult[];
  timestamp: string;
}
