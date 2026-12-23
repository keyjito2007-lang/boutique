// POST /api/describir  (solo la dueña): propone una descripción corta
import { preguntarGemini, limpiar } from "./_gemini.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  try {
    // Con RLS, la tabla admins solo devuelve una fila si la sesión es de la dueña
    const r = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || "" },
    });
    if (!r.ok || !(await r.json()).length) return res.status(401).json({ error: "No autorizado" });

    const datos = {
      nombre: limpiar(req.body?.nombre, 80),
      categoria: limpiar(req.body?.categoria, 30),
      colores: (Array.isArray(req.body?.colores) ? req.body.colores : []).slice(0, 8).map((c) => limpiar(c, 30)),
    };
    const salida = await preguntarGemini(
      "Escribe una descripción de máximo 2 frases, clara y amable, para una prenda. " +
      "Usa solo los datos dados. No inventes materiales, tela, medidas ni ofertas.",
      JSON.stringify(datos),
      { type: "OBJECT", properties: { descripcion: { type: "STRING" } }, required: ["descripcion"] },
    );
    res.status(200).json({ descripcion: limpiar(salida.descripcion, 300) });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: "La IA no respondió" });
  }
}
