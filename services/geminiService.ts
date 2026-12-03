import { GoogleGenAI, Type, Schema } from "@google/genai";
import { WooProduct } from "../types";

// The user's specific tree-structured WooCommerce category hierarchy
const CATEGORY_HIERARCHY = `
所有商品 > 傢俬 | Furiture > 客廳 | Living > 茶几 | Coffee table
所有商品 > 傢俬 | Furiture > 客廳 | Living > 小邊几 | Side Table
所有商品 > 傢俬 | Furiture > 客廳 | Living > 梳化 | sofa > 1pax
所有商品 > 傢俬 | Furiture > 客廳 | Living > 梳化 | sofa > 2Pax
所有商品 > 傢俬 | Furiture > 客廳 | Living > 梳化 | sofa > 3 Pax & Above
所有商品 > 傢俬 | Furiture > 書房 | Workspace > 書櫃 | Book Shelf
所有商品 > 傢俬 | Furiture > 書房 | Workspace > 辦公椅 | Office chairs
所有商品 > 傢俬 | Furiture > 書房 | Workspace > 書桌 | Home Desk
所有商品 > 傢俬 | Furiture > 玄關 | Entrance > 玄關椅 | Bench
所有商品 > 傢俬 | Furiture > 玄關 | Entrance > 玄關櫃 | Cabinet
所有商品 > 傢俬 | Furiture > 玄關 | Entrance > 鞋櫃 | Shoes cabinet
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 化妝台 | Vanity
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 床頭櫃 | Nightstand
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 睡床 | Bed > 子母床 | Pull out bed
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 睡床 | Bed > 睡床 | Bed (細尺寸)
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 睡床 | Bed > 睡床 | Bed (雙人或以上)
所有商品 > 傢俬 | Furiture > 睡房 | Bedroom > 衣櫃 | Closet
所有商品 > 傢俬 | Furiture > 組合傢俱 | Combination > 洞洞板 | pegboard
所有商品 > 傢俬 | Furiture > 組合傢俱 | Combination > 積木櫃 | cabinet combination
所有商品 > 傢俬 | Furiture > 組合傢俱 | Combination > 設計椅 | designer chair
所有商品 > 傢俬 | Furiture > 組合傢俱 | Combination > 迷你家具 | Small Size
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 伸縮餐桌 | Concertina Table
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 吧檯桌 | Bar table
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 吧檯椅 | Bar stools
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 長餐椅 | Bench
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 餐桌/椅組合 | Dining set
所有商品 > 傢俬 | Furiture > 飯廳 | Dining > 餐桌 | Dining table
所有商品 > 傢俬 | Furiture > 餐椅 | Chair
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 塗鴉板 | Drawing Board
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 安全圍欄 | Fence
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 扭扭車/四輪車 | Toy Car
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 搖搖馬 | Rocking Horse
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 玩具 | Toy
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 遊戲屋 | Playhouse
所有商品 > 傢俬 | Furiture > 小童房 | child room > 遊戲房 | Playroom > 鞦韆/滑梯 | Scramble / Slide
所有商品 > 傢俬 | Furiture > 小童房 | child room > 其他 | Others
所有商品 > 傢俬 | Furiture > 小童房 | child room > 學習坐廁 | Potty
所有商品 > 傢俬 | Furiture > 小童房 | child room > 洗澡用品 | Baby Bath
所有商品 > 傢俬 | Furiture > 小童房 | child room > 嬰兒/小童床
所有商品 > 傢俬 | Furiture > 小童房 | child room > 小桌椅 | Desk & Chair
所有商品 > 傢俬 | Furiture > 小童房 | child room > 收納 | Storage
`;

const PRODUCT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    name: {
      type: Type.STRING,
      description: "Traditional Chinese product title (HK/TW standard). Remove 1688 marketing fluff.",
    },
    source_id: {
      type: Type.STRING,
      description: "Extract the 1688 Product ID (offerId or itemId). It is usually a 10-12 digit number found in URLs or script variables.",
    },
    product_category_name: {
      type: Type.STRING,
      description: "Generic product type (e.g. '辦公椅'). Must be Traditional Chinese.",
    },
    regular_price: { type: Type.STRING, description: "Extract the highest tier price if multiple tiers exist." },
    sale_price: { type: Type.STRING },
    design_series: {
      type: Type.STRING,
      description: "Extract the style/series name. If it is Mid-century Vintage, return '中古復古系列 | Mid-century Vintage'. If it is White Oak (白橡木) or Cherry Wood (櫻桃木), use '原木自然系列 | Natural Wood'. Otherwise use '現代系列 | Modern'.",
    },
    short_description: {
      type: Type.STRING,
      description: "HTML <ul>: items: 商品尺寸, 商品材質, 設計系列, and '商品細節' (20-30 words based on technical data). ALL MUST BE Traditional Chinese.",
    },
    description_images: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    sku: { type: Type.STRING },
    categories: {
      type: Type.STRING,
      description: "Select the EXACT full path from the provided hierarchy list.",
    },
    images: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    type: {
      type: Type.STRING,
      enum: ["simple", "variable"],
    },
    variations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          attribute_name: { type: Type.STRING, description: "Must be Traditional Chinese (e.g. 顏色, 規格)." },
          option_value: { type: Type.STRING, description: "CLEAN SPECIFICATION: Strip the product title/series name from this value. For example, if product is '海納鞋櫃' and variation is '海納鞋櫃-黑色', return just '黑色'." },
          price: { type: Type.STRING },
          image_url: { type: Type.STRING }
        },
        required: ["attribute_name", "option_value", "price"]
      }
    }
  },
  required: ["name", "regular_price", "images", "type", "categories"],
};

export const extractProductData = async (htmlContent: string): Promise<WooProduct> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key missing");

    const ai = new GoogleGenAI({ apiKey });
    const truncatedHtml = htmlContent.length > 900000 ? htmlContent.substring(0, 900000) : htmlContent;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `You are an expert at extracting 1688.com product data into WooCommerce format.
          
          CRITICAL INSTRUCTIONS:
          1. TRADITIONAL CHINESE: Convert EVERYTHING to Traditional Chinese (HK/TW standard). Ensure no Simplified characters remain.
          2. SOURCE ID: Carefully look for "offerId", "itemId" or the product ID in the URL strings within the HTML. This is critical for SKU generation.
          3. SERIES UNIFICATION: 
             - Only use "中古復古系列 | Mid-century Vintage" if the style is explicitly mid-century/vintage with dark walnut or retro aesthetics.
             - If the product features "白橡木" (White Oak) or "櫻桃木" (Cherry Wood), DO NOT use the Vintage label. Use "原木自然系列 | Natural Wood" instead.
             - Be selective. Don't defaults to Vintage for every wooden product.
          4. CLEAN VARIATIONS: Many 1688 sellers repeat the whole product name in the variation/color labels. DO NOT do this. If a variation is named "海納鞋櫃 雙門 黑色", and the product name is "海納鞋櫃", simplify the variation to "雙門 黑色".
          5. CATEGORIZATION: Map the product to the most accurate path in this tree:
             ${CATEGORY_HIERARCHY}
          6. PRODUCT DETAILS: Detect specific technical details from 1688's specifications table (e.g., E1 board, silent rails, waterproof fabric). Write a 20-30 word "商品細節" summary in Traditional Chinese.

          HTML Content:
          ${truncatedHtml}`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: PRODUCT_SCHEMA,
      },
    });

    if (!response.text) throw new Error("No AI response");

    const data = JSON.parse(response.text) as WooProduct;
    const fixUrl = (url?: string) => {
        if (!url) return undefined;
        let cleanUrl = url.trim();
        if (cleanUrl.startsWith('//')) cleanUrl = `https:${cleanUrl}`;
        return cleanUrl;
    };

    let finalSeries = data.design_series || '現代系列 | Modern';
    
    // Safety check for wood types to avoid mislabeling
    const productText = (data.name + ' ' + (data.short_description || '')).toLowerCase();
    const isNaturalWood = productText.includes('白橡木') || productText.includes('櫻桃木') || productText.includes('原木色');
    
    if (isNaturalWood) {
      finalSeries = '原木自然系列 | Natural Wood';
    } else if (finalSeries.includes('中古') || finalSeries.toLowerCase().includes('mid-century')) {
      finalSeries = '中古復古系列 | Mid-century Vintage';
    }

    // Extract ALL images from the original HTML to ensure we don't miss anything for the download package
    const extract1688Images = (html: string): string[] => {
        const regex = /https?:\/\/[^\s"'<>\\]+\.(?:jpg|jpeg|png|gif|webp)/gi;
        const matches = html.match(regex) || [];
        return Array.from(new Set(matches));
    };
    
    const allDetectedImages = extract1688Images(htmlContent);

    return {
      ...data,
      design_series: finalSeries,
      images: data.images?.map(img => fixUrl(img) || '') || [],
      description_images: data.description_images?.map(img => fixUrl(img) || '') || [],
      detected_images: allDetectedImages.map(img => fixUrl(img) || '').filter(Boolean),
      stock_status: 'instock',
      type: (data.variations?.length || 0) > 0 ? 'variable' : 'simple'
    };
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw error;
  }
};

export const removeTextFromImage = async (base64Data: string, mimeType: string): Promise<string> => {
    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64Data } },
                    { text: "Remove ALL marketing text/logos. PRESERVE numbers and lines. Output image only." }
                ]
            }
        });

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData?.data) return part.inlineData.data;
            }
        }
        throw new Error("No image data");
    } catch (error) { throw error; }
};