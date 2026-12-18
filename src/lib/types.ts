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

export interface OrderItemDTO {
  id: string;
  orderId: string;
  productId: string;
  name: string;
  slug: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
}

export type OrderStatus = "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED";

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDTO[];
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
