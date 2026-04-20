import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ParsedBomItem {
  description: string;
  category: string;
  quantity: number;
  unit: string;
  unit_cost: number;
  notes: string;
}

function heuristicParse(text: string): ParsedBomItem[] {
  const items: ParsedBomItem[] = [];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 5);

  const qtyPatterns = [
    /^(\d+(?:\.\d+)?)\s+(.+)$/,
    /^(.+?)\s+(\d+(?:\.\d+)?)\s*(ea|lf|sf|bd|pr|box|lb|set|pc|pcs|each|linear|sheet|pair)?$/i,
    /^(.+?)[,\t;|](\d+(?:\.\d+)?)[,\t;|]?(.*)$/,
  ];

  for (const line of lines) {
    if (/^(description|item|material|qty|quantity|unit|cost|total|#)/i.test(line)) continue;
    if (/^[-=]{3,}/.test(line)) continue;

    let description = '';
    let quantity = 1;
    let unit = 'ea';

    const csvMatch = line.match(/^(.+?)[,\t;|](\d+(?:\.\d+)?)[,\t;|]?\s*(ea|lf|sf|bd|pr|box|lb|set|pc|pcs|each|linear|sheet|pair)?/i);
    if (csvMatch) {
      description = csvMatch[1].trim();
      quantity = parseFloat(csvMatch[2]) || 1;
      unit = csvMatch[3]?.toLowerCase() || 'ea';
    } else {
      const startQty = line.match(/^(\d+(?:\.\d+)?)\s+x?\s*(.+)/i);
      if (startQty) {
        quantity = parseFloat(startQty[1]) || 1;
        description = startQty[2].trim();
      } else {
        const endQty = line.match(/^(.+?)\s+[x×]\s*(\d+(?:\.\d+)?)\s*(?:\(?(ea|lf|sf|bd|pr|box|lb|set|pc|pcs|each)?\)?)?$/i);
        if (endQty) {
          description = endQty[1].trim();
          quantity = parseFloat(endQty[2]) || 1;
          unit = endQty[3]?.toLowerCase() || 'ea';
        } else {
          description = line.replace(/^\d+\.\s*/, '').trim();
        }
      }
    }

    if (!description || description.length < 2) continue;

    const unitMatch = description.match(/\b(\d+(?:\.\d+)?)\s*(lf|sf|ln\.?\s*ft|sq\.?\s*ft|linear\s*ft|linear\s*foot)\b/i);
    if (unitMatch) {
      if (quantity === 1) quantity = parseFloat(unitMatch[1]);
      unit = unitMatch[2].toLowerCase().startsWith('lf') || unitMatch[2].toLowerCase().includes('lin') ? 'lf' : 'sf';
    }

    const catKeywords: Record<string, string[]> = {
      'Base Cabinets': ['base cab', 'base unit', 'lower cab'],
      'Wall Cabinets': ['wall cab', 'upper cab', 'overhead'],
      'Tall Cabinets': ['pantry', 'tall cab', 'full height', 'oven tower', 'utility cab'],
      'Countertops': ['countertop', 'counter top', 'laminate top', 'granite', 'quartz', 'marble'],
      'Hardware': ['hinge', 'pull', 'knob', 'slide', 'handle', 'drawer slide', 'soft close'],
      'Sheet Goods': ['plywood', 'mdf', 'melamine', 'particleboard', '4x8', 'sheet'],
      'Trim & Molding': ['crown', 'molding', 'moulding', 'toe kick', 'toe-kick', 'light rail', 'trim'],
      'Specialty': ['lazy susan', 'corner', 'blind corner', 'spice rack', 'pull-out'],
    };

    let category = 'Materials';
    const descLower = description.toLowerCase();
    for (const [cat, keywords] of Object.entries(catKeywords)) {
      if (keywords.some(k => descLower.includes(k))) {
        category = cat;
        break;
      }
    }

    items.push({ description, category, quantity, unit, unit_cost: 0, notes: '' });
  }

  return items;
}

async function parseWithAI(text: string, openaiKey: string): Promise<ParsedBomItem[]> {
  const systemPrompt = `You are a materials takeoff specialist for cabinet and millwork contractors.
Extract a structured Bill of Materials from the provided text.
Return ONLY a valid JSON array. Each item must have:
- description: string (clear material description)
- category: string (one of: "Base Cabinets", "Wall Cabinets", "Tall Cabinets", "Specialty", "Hardware", "Sheet Goods", "Countertops", "Trim & Molding", "Materials", "Other")
- quantity: number (positive number)
- unit: string (ea, lf, sf, pr, bd, box, lb, set — use lowercase abbreviation)
- unit_cost: number (if mentioned, otherwise 0)
- notes: string (any relevant notes, dimensions, or finish info)

Rules:
- Combine similar items into single entries with summed quantities
- Ignore headers, totals, page numbers, and non-material text
- Infer category from description when not stated
- If quantity is unclear, default to 1
- Return an empty array [] if no materials are found`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Extract BOM items from this document:\n\n${text.slice(0, 12000)}` },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content ?? '{}';
  const parsed = JSON.parse(content);

  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed.items)) return parsed.items;
  if (Array.isArray(parsed.bom)) return parsed.bom;
  if (Array.isArray(parsed.materials)) return parsed.materials;
  return [];
}

async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (name.endsWith('.txt') || name.endsWith('.csv') || name.endsWith('.tsv')) {
    return new TextDecoder().decode(bytes);
  }

  if (name.endsWith('.pdf')) {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const chunks: string[] = [];
    const streamRe = /BT([\s\S]*?)ET/g;
    let m;
    while ((m = streamRe.exec(text)) !== null) {
      const inner = m[1];
      const tjRe = /\(((?:[^()\\]|\\.)*)\)\s*Tj/g;
      const tjArrRe = /\[((?:[^\[\]]|\[(?:[^\[\]])*\])*)\]\s*TJ/g;
      let tj;
      while ((tj = tjRe.exec(inner)) !== null) {
        chunks.push(tj[1].replace(/\\(\d{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8))).replace(/\\\\/g, '\\').replace(/\\\(/g, '(').replace(/\\\)/g, ')'));
      }
      while ((tj = tjArrRe.exec(inner)) !== null) {
        const arrContent = tj[1].replace(/\(((?:[^()\\]|\\.)*)\)/g, (_, s) => s.replace(/\\(\d{3})/g, (__, oct) => String.fromCharCode(parseInt(oct, 8))));
        chunks.push(arrContent.replace(/[^a-zA-Z0-9 .,\-\/'":;()[\]]/g, ' '));
      }
    }
    const pdfText = chunks.join(' ').replace(/\s+/g, ' ').trim();
    if (pdfText.length > 50) return pdfText;
    return text.replace(/[^\x20-\x7E\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  if (name.endsWith('.docx') || name.endsWith('.xlsx') || name.endsWith('.xls') || name.endsWith('.doc')) {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const xmlTextRe = /<[wW]:t[^>]*>([^<]+)<\/[wW]:t>/g;
    const chunks: string[] = [];
    let m;
    while ((m = xmlTextRe.exec(text)) !== null) {
      chunks.push(m[1]);
    }
    if (chunks.length > 0) {
      return chunks.join(' ').replace(/\s+/g, ' ').trim();
    }
    const cellRe = /<[cv]:[^>]*>([^<]{1,200})<\/[cv]:[^>]*>/g;
    while ((m = cellRe.exec(text)) !== null) {
      chunks.push(m[1]);
    }
    if (chunks.length > 0) return chunks.join('\n').trim();
    return text.replace(/[^\x20-\x7E\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  return new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/[^\x20-\x7E\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return new Response(JSON.stringify({ error: "File too large. Maximum size is 10MB." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const allowedTypes = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv', '.tsv'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(ext)) {
      return new Response(JSON.stringify({ error: `Unsupported file type. Allowed: ${allowedTypes.join(', ')}` }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const extractedText = await extractTextFromFile(file);

    if (!extractedText || extractedText.trim().length < 10) {
      return new Response(JSON.stringify({ error: "Could not extract readable text from the file. Please try a text-based PDF, Word document, or CSV file." }), { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    let items: ParsedBomItem[] = [];
    let parseMethod = 'heuristic';

    if (openaiKey) {
      try {
        items = await parseWithAI(extractedText, openaiKey);
        parseMethod = 'ai';
      } catch (aiErr) {
        console.error("AI parse failed, falling back to heuristic:", aiErr);
        items = heuristicParse(extractedText);
      }
    } else {
      items = heuristicParse(extractedText);
    }

    const validItems = items.filter(i => i.description && i.description.trim().length > 1 && i.quantity > 0);

    return new Response(JSON.stringify({
      items: validItems,
      parse_method: parseMethod,
      extracted_text_length: extractedText.length,
      item_count: validItems.length,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("parse-bom-import error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
