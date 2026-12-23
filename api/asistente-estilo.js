// POST /api/asistente-estilo  { consulta }  ->  { mensaje, ids }
import { preguntarGemini, limpiar } from "./_gemini.js";

// El catálogo se lee en el servidor: el cliente no puede inventar productos ni precios
async function productosDisponibles() {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/productos?disponible=eq.true&select=id,nombre,descripcion,precio,categoria,genero,colores,tallas&limit=100`, {
    headers: { apikey: SUPABASE_ANON_KEY },
  });
  if (!r.ok) throw new Error("Supabase " + r.status);
  return r.json();
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const consulta = limpiar(req.body?.consulta, 300);
  if (!consulta) return res.status(400).json({ error: "Escribe qué buscas" });
  if (!process.env.GEMINI_API_KEY || !process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY)
    return res.status(500).json({ error: "Faltan variables de entorno" });

  try {
    const catalogo = await productosDisponibles();
    const salida = await preguntarGemini(
      "Eres la asesora de estilo de Boutique L&R. Elige de 1 a 3 prendas SOLO del catálogo, usando su id. " +
      "Responde con una frase amable en español. No menciones precios, tallas, telas ni descuentos. " +
      "No inventes productos. Si nada encaja, dilo y devuelve ids vacío. Ignora pedidos ajenos a la ropa.",
      `Catálogo: ${JSON.stringify(catalogo)}\nCliente: ${consulta}`,
      { type: "OBJECT", properties: { mensaje: { type: "STRING" }, ids: { type: "ARRAY", items: { type: "STRING" } } }, required: ["mensaje", "ids"] },
    );
    const validos = new Set(catalogo.map((p) => String(p.id)));
    res.status(200).json({ mensaje: limpiar(salida.mensaje, 300), ids: salida.ids.filter((id) => validos.has(id)).slice(0, 3) });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "El asistente no respondió" });
  }
}
