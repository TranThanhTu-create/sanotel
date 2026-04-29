import express from "express";
import cors from "cors";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Initialize modern SDK
// We will initialize it inside the request to ensure we catch api key errors properly

app.post("/api/analyze", async (req, res) => {
  try {
    const { image, description, roomType } = req.body;

    const apiKey = process.env.CUSTOM_API_KEY || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(401).json({ 
        error: "Hệ thống thiếu GEMINI_API_KEY hoặc CUSTOM_API_KEY. Vui lòng thêm biến môi trường và thiết lập API Key hợp lệ." 
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      Act as a professional interior designer and estimator for Sanotel Vietnam. 
      Your task is to design furniture for a ${roomType} based on the provided image and description.
      
      Description from user: ${description || "No specific instructions provided."}

      STRICT RULES FOR PRICING & MATERIALS (SANOTEL STANDARDS):
      1. Primary Material: MDF chống ẩm lõi xanh An Cường phủ Melamine.
      2. Kệ TV: 2,600,000 - 3,200,000 VND/Md.
      3. Tủ bếp (Kitchen cabinets): 3,400,000 - 4,500,000 VND/Md.
      4. Giường (Bed): 8,000,000 - 18,000,000 VND/cái.
      5. Tủ quần áo (Wardrobe): 3,000,000 - 4,200,000 VND/m2.
      6. Hardware: Bản lề giảm chấn Vickini.
      7. Note: Providing price in VND.

      OUTPUT FORMAT:
      Return ONLY a VALID JSON object. Do not include markdown formatting or extra text.
      The JSON must contain:
      {
        "totalAmount": number,
        "categories": [
          {
            "name": "I/Phòng khách" (or appropriate room name per Sanotel style),
            "items": [
              {
                "id": number,
                "name": string,
                "description": string,
                "dimensions": { "length": number, "width": number, "height": number },
                "unit": "Md" | "Cái" | "M2" | "Bộ",
                "quantity": number,
                "unitPrice": number,
                "total": number,
                "aiSuggestion": string
              }
            ]
          }
        ],
        "overallDesignPhilosophy": string,
        "designSuggestions": [
          "Detailed suggestion 1",
          "Detailed suggestion 2"
        ]
      }
    `;

    let textResponse;
    const config = {
      responseMimeType: "application/json"
    };

    let generatedImageUrl = "";

    const imagePrompt = `Professional interior design photography, high-end visualization of a ${roomType}. ${description || "Modern, extremely stylish interior"}. Photorealistic, 8k resolution, architectural digest style, beautifully lit.`;

    const fetchImage = async () => {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [{ text: imagePrompt }],
          },
        });
        
        if (response.candidates && response.candidates.length > 0 && response.candidates[0].content.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
              const base64EncodeString = part.inlineData.data;
              return `data:${part.inlineData.mimeType || "image/jpeg"};base64,${base64EncodeString}`;
            }
          }
        }
      } catch (err) {
        console.error("Image generation error:", err);
      }
      return null;
    };

    if (image) {
      const mimeType = image.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,/)?.[1] || "image/jpeg";
      const base64Data = image.split(",")[1];
      
      const textPromise = ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { data: base64Data, mimeType: mimeType } }
          ]
        },
        config: config
      });

      const imagePromise = fetchImage();

      const [textRes, imgRes] = await Promise.all([textPromise, imagePromise]);
      textResponse = textRes;
      if (imgRes) generatedImageUrl = imgRes;

    } else {
      const textPromise = ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: config
      });

      const imagePromise = fetchImage();

      const [textRes, imgRes] = await Promise.all([textPromise, imagePromise]);
      textResponse = textRes;
      if (imgRes) generatedImageUrl = imgRes;
    }

      let text = textResponse.text?.trim() || "";
      
      // Robust JSON extraction
      let jsonString = text;
      // Strip markdown code blocks if present
      if (text.includes("```json")) {
        jsonString = text.split("```json")[1].split("```")[0].trim();
      } else if (text.includes("```")) {
        jsonString = text.split("```")[1].split("```")[0].trim();
      } else {
        const jsonStart = text.indexOf("{");
        const jsonEnd = text.lastIndexOf("}") + 1;
        if (jsonStart !== -1 && jsonEnd !== -1) {
          jsonString = text.substring(jsonStart, jsonEnd);
        }
      }
      
      try {
        const parsedData = JSON.parse(jsonString);
        if (generatedImageUrl) {
          parsedData.generatedImage = generatedImageUrl;
        }
        res.json(parsedData);
    } catch (parseErr) {
      console.error("JSON Parse Error. Raw text:", text);
      res.status(500).json({ error: "Thất bại khi xử lý dữ liệu từ AI. Phản hồi không đúng định dạng.", rawResponse: text });
    }

  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    
    // Check if it's an API key error
    if (error.message && error.message.includes("API key not valid")) {
      return res.status(401).json({ 
        error: "Mã API Key mặc định bị lỗi. Vui lòng bấm 'Add secret' trong Cài đặt, đặt tên là CUSTOM_API_KEY và dán mã Gemini API thật của bạn vào đó."
      });
    }

    // Check if it's a high demand error
    if (error.message && (error.message.includes("high demand") || error.message.includes("503") || error.message.includes("UNAVAILABLE"))) {
      return res.status(503).json({ 
        error: "Hệ thống AI của Google hiện đang quá tải do nhu cầu cao. Đây là tình trạng tạm thời của máy chủ Google, xin bạn vui lòng đợi vài phút rồi thử lại nhé!"
      });
    }

    res.status(500).json({ error: error.message || "Lỗi máy chủ nội bộ. Vui lòng thử lại sau." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
