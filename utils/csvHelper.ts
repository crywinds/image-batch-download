import { WooProduct } from '../types';

export interface ImageAsset {
    originalUrl: string;
    filename: string;
    fullHostedUrl: string; // The URL that will be in the CSV
    type: 'main' | 'description';
}

const IMAGE_URL_PREFIX = 'https://www.natsuhouse.com.hk/wp-content/uploads/2025/AI/';

/**
 * Escapes a field for CSV format (Excel compatible).
 */
const escapeCsvField = (field: string | number | undefined | null): string => {
  if (field === undefined || field === null) return '';
  const stringValue = String(field);
  
  if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('\r')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

/**
 * Clean 1688/Alibaba image URLs to get high-res original files.
 */
export const getCleanImageUrl = (url: string): string => {
  if (!url) return '';
  let cleanUrl = url.trim();
  if (cleanUrl.startsWith('//')) cleanUrl = `https:${cleanUrl}`;
  // Remove resizing parameters to get original quality
  cleanUrl = cleanUrl.replace(/(_\d+x\d+[^.]*|_\d+x\d+|[._]q\d+|.search)(?=\.[a-z]+$|$)/i, '');
  return cleanUrl;
};

/**
 * Extracts file extension from URL.
 */
export const getFileExtension = (url: string): string => {
  try {
    const urlWithoutQuery = url.split('?')[0];
    const urlExt = urlWithoutQuery.split('.').pop()?.toLowerCase();
    if (urlExt === 'webp') return 'jpg';
    if (urlExt && ['jpg', 'jpeg', 'png', 'gif'].includes(urlExt)) {
      return urlExt;
    }
  } catch (e) {}
  return 'jpg';
};

/**
 * Generates the SKU based on the 1688 Offer ID (source_id), taking only the last 6 digits.
 */
export const generateNatsuSku = (product: WooProduct, prefix: string = 'NATSU-'): string => {
  // 1. If AI successfully found the 1688 Offer ID, use the last 6 digits.
  if (product.source_id && /^\d+$/.test(product.source_id)) {
      const shortId = product.source_id.length > 6 ? product.source_id.slice(-6) : product.source_id;
      return `${prefix}${shortId}`;
  }

  // 2. Fallback to existing SKU if provided and numeric (last 6 digits)
  if (product.sku && /^\d+$/.test(product.sku)) {
     const shortId = product.sku.length > 6 ? product.sku.slice(-6) : product.sku;
     return `${prefix}${shortId}`;
  }

  // 3. Fallback to extracting digits from image URL (last 6 digits)
  if (product.images && product.images.length > 0) {
    let mainImageUrl = getCleanImageUrl(product.images[0]);
    const allDigits = mainImageUrl.replace(/\D/g, '');
    if (allDigits.length >= 6) {
      return `${prefix}${allDigits.slice(-6)}`;
    }
  }
  
  // 4. Ultimate fallback (Timestamp last 6 digits)
  return `${prefix}${Date.now().toString().slice(-6)}`;
};

/**
 * Prepares a unique SKU map for the entire batch of products.
 */
export const prepareBatchData = (products: WooProduct[], skuPrefix: string = 'NATSU-'): Map<WooProduct, string> => {
    const skuMap = new Map<WooProduct, string>();
    const usedSkus = new Set<string>();
 
    products.forEach(p => {
        let baseSku = generateNatsuSku(p, skuPrefix);
        let uniqueSku = baseSku;
        let counter = 1;
        while(usedSkus.has(uniqueSku)) {
            uniqueSku = `${baseSku}-${counter}`;
            counter++;
        }
        usedSkus.add(uniqueSku);
        skuMap.set(p, uniqueSku);
    });
    
    return skuMap;
 };

/**
 * Extract image src URLs from an HTML string
 */
const extractImageUrlsFromHtml = (html: string): string[] => {
    if (!html) return [];
    const regex = /<img[^>]+src\s*=\s*["']([^"']+)["'][^>]*>/gi;
    const urls: string[] = [];
    let match;
    while ((match = regex.exec(html)) !== null) {
        if (match[1]) urls.push(match[1]);
    }
    return urls;
};

/**
 * Replace remote image URLs in HTML with hosted URLs
 */
const replaceRemoteUrlsWithHosted = (html: string, urlMap: Map<string, string>): string => {
    if (!html) return '';
    return html.replace(/<img[^>]+src\s*=\s*["']([^"']+)["'][^>]*>/gi, (match, src) => {
       const clean = getCleanImageUrl(src);
       const hosted = urlMap.get(clean);
       // If we have a mapped hosted URL, replace the src
       if (hosted) {
           return match.replace(src, hosted);
       }
       return match;
    });
};

/**
 * Centralized logic to generate filenames for all images.
 */
export const getDownloadableImages = (product: WooProduct, sku: string): ImageAsset[] => {
    const assets: ImageAsset[] = [];
    
    // 1. Process Main Images
    const mainImages = product.images?.map(getCleanImageUrl) || [];
    const variationImages = product.variations
        ?.map(v => getCleanImageUrl(v.image_url || ''))
        .filter(url => !!url) || [];
    
    const uniqueMainUrls = Array.from(new Set([...mainImages, ...variationImages]));

    uniqueMainUrls.forEach((url, index) => {
        const ext = getFileExtension(url);
        const filename = `${sku}-${index + 1}.${ext}`;
        assets.push({
            originalUrl: url,
            filename: filename,
            fullHostedUrl: `${IMAGE_URL_PREFIX}${filename}`,
            type: 'main'
        });
    });

    // 2. Process Description Images (from array AND from HTML content AND from raw detection)
    const arrayDescImages = product.description_images?.map(getCleanImageUrl) || [];
    const shortDescImages = extractImageUrlsFromHtml(product.short_description || '').map(getCleanImageUrl);
    const fullDescImages = extractImageUrlsFromHtml(product.description || '').map(getCleanImageUrl);
    const detectedImages = product.detected_images?.map(getCleanImageUrl) || [];

    const uniqueDescUrls = Array.from(new Set([...arrayDescImages, ...shortDescImages, ...fullDescImages, ...detectedImages]));
    
    uniqueDescUrls.forEach((url, index) => {
        const ext = getFileExtension(url);
        const filename = `${sku}-desc-${index + 1}.${ext}`;
        assets.push({
            originalUrl: url,
            filename: filename,
            fullHostedUrl: `${IMAGE_URL_PREFIX}${filename}`,
            type: 'description'
        });
    });

    return assets;
};

/**
 * Helper to generate rows for a single product.
 */
const generateProductRows = (product: WooProduct, sku: string, currentIdRef?: { value: number }): string[][] => {
  const assets = getDownloadableImages(product, sku);
  const urlToHostedUrlMap = new Map<string, string>();
  const descHostedUrls: string[] = [];

  assets.forEach(asset => {
      urlToHostedUrlMap.set(asset.originalUrl, asset.fullHostedUrl);
      if (asset.type === 'description') {
          descHostedUrls.push(asset.fullHostedUrl);
      }
  });

  // Re-construct Description HTML
  // Note: We only use the images that were explicitly designated for the description content (array or html)
  // We do NOT indiscriminately dump all 'detected' images into the description HTML, 
  // but they are available in the map so if they appear in the HTML, they get replaced.
  
  let descriptionHtml = '';
  // Default behavior: Create a vertical stack of description images from the array
  if (product.description_images && product.description_images.length > 0) {
      const validDescUrls = product.description_images
        .map(getCleanImageUrl)
        .map(url => urlToHostedUrlMap.get(url)) // Get the hosted URL
        .filter(url => url && !url.toLowerCase().endsWith('.gif')); // Filter invalid or gifs if needed
      
        descriptionHtml = validDescUrls.map(url => 
          `<img src="${url}" alt="" class="alignnone size-full" width="700" />`
      ).join('<br/>');
  } else {
      // Fallback: If no description_images array, but there is product.description HTML, use that with replaced URLs
      descriptionHtml = replaceRemoteUrlsWithHosted(product.description || '', urlToHostedUrlMap);
  }

  // Update Short Description to use hosted URLs
  const finalShortDescription = replaceRemoteUrlsWithHosted(product.short_description || '', urlToHostedUrlMap);

  const allMainAssets = assets.filter(a => a.type === 'main');
  const parentImagesStr = allMainAssets.map(a => a.fullHostedUrl).join(', ');
  const mainImageFullUrl = allMainAssets.length > 0 ? allMainAssets[0].fullHostedUrl : '';
  
  const rows: string[][] = [];

  const getNextId = () => {
    if (!currentIdRef) return '';
    const id = currentIdRef.value.toString();
    currentIdRef.value += 1;
    return id;
  };

  const parentId = getNextId();
  const attributeName = product.variations && product.variations.length > 0 
    ? (product.variations[0].attribute_name || '顏色分類') 
    : '';

  const sourceId = product.source_id || '';

  if (product.type === 'simple' || !product.variations || product.variations.length === 0) {
    const row = [
      parentId,                        // 0: 代碼
      'simple',                        // 1: 類型
      sku,                             // 2: 貨號
      '',                              // 3: GTIN...
      product.name,                    // 4: 名稱
      '1',                             // 5: 已發佈
      '0',                             // 6: 是特色商品？
      'visible',                       // 7: 目錄的可見度
      finalShortDescription,           // 8: 簡短內容說明 (Updated with hosted URLs)
      descriptionHtml,                 // 9: 描述 (Updated with hosted URLs)
      '', '',                          // 10-11
      'taxable',                       // 12: 稅金狀態
      '',                              // 13: 稅率類別
      '1',                             // 14: 有庫存？
      '', '', '0', '0',                // 15-18
      product.weight || '',            // 19: 重量
      '', '', '',                      // 20-22
      '1',                             // 23
      '',                              // 24
      product.sale_price,              // 25
      product.regular_price,           // 26
      product.categories,              // 27
      '', '',                          // 28-29
      parentImagesStr,                 // 30
      '', '', '', '', '', '', '', '', '', // 31-39
      product.brand || '',             // 40
      '', '', '', '',                  // 41-44
      sourceId                         // 45: 1688 編號 (Reference)
    ];
    rows.push(row);
  } else {
    const allOptionValues = Array.from(new Set(product.variations.map(v => v.option_value))).join(', ');
    const parentRow = [
      parentId, 'variable', sku, '', product.name, '1', '0', 'visible',
      finalShortDescription, descriptionHtml, '', '', 'taxable', '',
      '1', '', '', '0', '0', product.weight || '', '', '', '', '1', '',
      product.sale_price, product.regular_price, product.categories, '', '',
      parentImagesStr, '', '', '', '', '', '', '', '', '', product.brand || '',
      attributeName, allOptionValues, '1', '0',
      sourceId                         // 45: 1688 編號
    ];
    rows.push(parentRow);

    product.variations.forEach((variation, index) => {
      const variationSku = `${sku}-${index + 1}`;
      const childId = getNextId();
      let variationImageFullUrl = mainImageFullUrl; 
      if (variation.image_url) {
          const specificUrl = urlToHostedUrlMap.get(getCleanImageUrl(variation.image_url));
          if (specificUrl) variationImageFullUrl = specificUrl;
      }
      const variationName = `${product.name} - ${variation.option_value}`;
      const childRow = [
        childId, 'variation', variationSku, '', variationName, '1', '0', 'visible',
        '', '', '', '', 'taxable', 'parent', '1', '', '', '0', '0', product.weight || '',
        '', '', '', '0', '', variation.price, variation.price, '', '', '',
        variationImageFullUrl, '', '', sku, '', '', '', '', '', (index + 1).toString(),
        '', attributeName, variation.option_value, '', '0',
        sourceId                       // 45: 1688 編號
      ];
      rows.push(childRow);
    });
  }
  return rows;
};

export const generateWooCommerceCsv = (
    products: WooProduct[], 
    skuMap: Map<WooProduct, string>, 
    startIdStr?: string
): string => {
  const headers = [
    '代碼', '類型', '貨號', 'GTIN, UPC, EAN, or ISBN', '名稱', '已發佈', '是特色商品？', '目錄的可見度',
    '簡短內容說明', '描述', '折扣價開始日期', '折扣價結束日期', '稅金狀態', '稅率類別', '有庫存？',
    '庫存', '低庫存量', '允許無庫存下單嗎？', '單獨銷售?', '重量 (公斤)', '長 (公分)',
    '寬 (公分)', '高 (公分)', '允許客戶評論嗎？', '購買備註', '折扣價', '原價', '分類',
    '標籤', '運送類別', '圖片', '下載限制', '下載點過期天數', '上層', '組合商品',
    '追加銷售', '交叉銷售', '外部網址', '按鈕文字', '位置', '品牌',
    '屬性 1 名稱', '屬性 1 值', '屬性 1 可見', '屬性 1 全域',
    '1688 編號'
  ];

  let allRows: string[][] = [];
  let currentIdRef: { value: number } | undefined = undefined;
  if (startIdStr && !isNaN(parseInt(startIdStr))) {
      currentIdRef = { value: parseInt(startIdStr) };
  }

  products.forEach((product) => {
      const sku = skuMap.get(product) || generateNatsuSku(product);
      allRows = [...allRows, ...generateProductRows(product, sku, currentIdRef)];
  });

  return [
    headers.map(escapeCsvField).join(','),
    ...allRows.map(row => row.map(escapeCsvField).join(','))
  ].join('\n');
};