export interface ProductItem {
  title?: string;
  name?: string; // used by Walmart
  price?: number;
  price_inr?: number;
  rating?: number;
  review_count?: number;
  image_url?: string;
  url?: string;
}

export interface SearchResults {
  product: string;
  original_product?: string;
  is_refined?: boolean;
  amazon_products: ProductItem[];
  flipkart_products: ProductItem[];
  walmart_products: ProductItem[];
  ebay_products: ProductItem[];
  cheapest_store: string;
  best_store: string;
  ai_recommendation: string;
  savings: number;
  simulated: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}
