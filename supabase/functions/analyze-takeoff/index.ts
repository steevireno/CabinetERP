import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TakeoffItem {
  category: string;
  description: string;
  quantity: number;
  unit: string;
  width: number | null;
  height: number | null;
  depth: number | null;
  unit_cost: number;
  notes: string;
}

const SYSTEM_PROMPT = `You are an expert cabinet and millwork estimator performing a takeoff from architectural drawings and blueprints.

Analyze the provided drawing and extract a complete Bill of Materials takeoff list.

For each item found, return:
- category: one of "base_cabinet", "wall_cabinet", "island_cabinet", "tall_cabinet", "door", "drawer", "hinge", "handle", "pull", "countertop", "crown_molding", "light_rail", "toe_kick", "filler", "panel", "other"
- description: detailed description including cabinet code if visible (e.g., "Base Cabinet B36 - Sink Base")
- quantity: numeric count
- unit: "ea", "lin ft", "sq ft", "pr" etc.
- width: width in inches (null if not applicable)
- height: height in inches (null if not applicable)
- depth: depth in inches (null if not applicable)
- unit_cost: estimated market unit cost in USD (use realistic cabinetry pricing)
- notes: where on the drawing this was found or any relevant notes

Rules:
- Count every cabinet, door, drawer, and hardware item visible
- Note dimensions from dimension lines or labels when present
- Estimate dimensions from scale when not labeled
- For hardware like hinges: use 2 per door as standard
- For countertops: calculate square footage from dimensions shown
- For moldings and toe kicks: calculate linear footage
- Return ONLY a valid JSON object with an "items" array
- Be thorough - a typical kitchen has 15-30 line items`;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function analyzeWithOpenAI(
  imageBase64: string,
  mimeType: string,
  openaiKey: string
): Promise<TakeoffItem[]> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please analyze this architectural drawing and extract a complete cabinet and hardware takeoff list. Return a JSON object with an 'items' array.",
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${imageBase64}`,
                detail: "high",
              },
            },
          ],
        },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content);

  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.items)) return parsed.items;
  if (Array.isArray(parsed.takeoff)) return parsed.takeoff;
  return [];
}

async function analyzePdfWithOpenAI(
  pdfBuffer: ArrayBuffer,
  openaiKey: string
): Promise<TakeoffItem[]> {
  const base64 = toBase64(pdfBuffer);

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `${SYSTEM_PROMPT}\n\nPlease analyze this architectural PDF drawing and extract a complete cabinet and hardware takeoff list. Return a JSON object with an 'items' array.`,
            },
            {
              type: "input_file",
              filename: "blueprint.pdf",
              file_data: `data:application/pdf;base64,${base64}`,
            },
          ],
        },
      ],
      temperature: 0.1,
      text: { format: { type: "json_object" } },
      max_output_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI Responses API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const content = data.output?.[0]?.content?.[0]?.text ?? "{}";
  const parsed = JSON.parse(content);

  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.items)) return parsed.items;
  if (Array.isArray(parsed.takeoff)) return parsed.takeoff;
  return [];
}

function validateAndNormalizeItems(items: TakeoffItem[]): TakeoffItem[] {
  const validCategories = new Set([
    "base_cabinet", "wall_cabinet", "island_cabinet", "tall_cabinet",
    "door", "drawer", "hinge", "handle", "pull", "countertop",
    "crown_molding", "light_rail", "toe_kick", "filler", "panel", "other",
  ]);

  return items
    .filter(item => item.description && item.description.trim().length > 1)
    .map(item => ({
      category: validCategories.has(item.category) ? item.category : "other",
      description: String(item.description).trim(),
      quantity: Math.max(0.01, Number(item.quantity) || 1),
      unit: String(item.unit || "ea").trim(),
      width: item.width != null ? Number(item.width) || null : null,
      height: item.height != null ? Number(item.height) || null : null,
      depth: item.depth != null ? Number(item.depth) || null : null,
      unit_cost: Math.max(0, Number(item.unit_cost) || 0),
      notes: String(item.notes || "").trim(),
    }));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      return new Response(JSON.stringify({ error: "AI analysis is not configured. Please add an OpenAI API key." }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const takeoffId = formData.get("takeoff_id") as string | null;
    const storagePathParam = formData.get("storage_path") as string | null;

    let fileBuffer: ArrayBuffer;
    let fileName: string;
    let fileMime: string;

    if (file && file.size > 0) {
      const maxSize = 20 * 1024 * 1024;
      if (file.size > maxSize) {
        return new Response(JSON.stringify({ error: "File too large. Maximum size is 20MB." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      fileBuffer = await file.arrayBuffer();
      fileName = file.name;
      fileMime = file.type || "";
    } else if (storagePathParam) {
      const serviceClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      const { data: blobData, error: dlError } = await serviceClient.storage
        .from("takeoff-blueprints")
        .download(storagePathParam);
      if (dlError || !blobData) {
        throw new Error(`Failed to download blueprint from storage: ${dlError?.message ?? "unknown error"}`);
      }
      fileBuffer = await blobData.arrayBuffer();
      fileName = storagePathParam.split("/").pop() ?? "blueprint";
      fileMime = blobData.type || "";
    } else {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rawExt = fileName.split(".").pop()?.toLowerCase() ?? "";
    const imageExts = new Set(["jpg", "jpeg", "png", "webp", "gif", "tiff", "tif"]);
    const isImageByMime = fileMime.startsWith("image/");
    const isPdfByMime = fileMime === "application/pdf";
    const isImage = imageExts.has(rawExt) || isImageByMime;
    const isPdf = rawExt === "pdf" || isPdfByMime;

    if (!isImage && !isPdf) {
      return new Response(JSON.stringify({ error: `Unsupported file type (ext: "${rawExt}", mime: "${fileMime}"). Please upload an image (JPG, PNG, WEBP) or PDF.` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let rawItems: TakeoffItem[];
    if (isImage) {
      const base64 = toBase64(fileBuffer);
      const mimeForApi = fileMime.startsWith("image/")
        ? fileMime
        : `image/${rawExt === "jpg" ? "jpeg" : rawExt}`;
      rawItems = await analyzeWithOpenAI(base64, mimeForApi, openaiKey);
    } else {
      rawItems = await analyzePdfWithOpenAI(fileBuffer, openaiKey);
    }

    const items = validateAndNormalizeItems(rawItems);

    const totalCost = items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);
    const confidence = items.length > 0
      ? Math.min(97, Math.max(72, 80 + Math.floor(items.length * 0.5)))
      : 0;

    if (takeoffId) {
      await supabaseClient
        .from("takeoffs")
        .update({ ai_confidence: confidence })
        .eq("id", takeoffId);
    }

    return new Response(
      JSON.stringify({
        items,
        item_count: items.length,
        estimated_total: totalCost,
        ai_confidence: confidence,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("analyze-takeoff error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
