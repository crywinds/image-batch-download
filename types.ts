export interface Variation {
  attribute_name: string; // e.g. "顏色分類"
  option_value: string;   // e.g. "黑色"
  price: string;          // e.g. "100"
  image_url?: string;     // Specific image for this variation
  stock_status?: 'instock' | 'outofstock';
}

export interface WooProduct {
  name: string;
  regular_price: string;
  sale_price: string;
  short_description: string;
  description: string;
  sku: string;
  source_id?: string;     // The unique 1688 offer ID
  categories: string;
  images: string[];
  description_images?: string[]; 
  detected_images?: string[]; // All images detected in raw HTML
  stock_status: 'instock' | 'outofstock' | 'onbackorder';
  weight?: string;
  type: 'simple' | 'variable';
  variations?: Variation[]; 
  original_name?: string; 
  product_category_name?: string; 
  brand?: string; 
  design_series?: string; 
}

export interface ExtractionResult {
  success: boolean;
  data?: WooProduct;
  error?: string;
}

export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}