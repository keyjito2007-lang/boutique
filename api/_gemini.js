// Ayudante compartido (el guion bajo evita que Vercel lo publique como ruta)
export async function preguntarGemini(instruccion, texto, esquema) {
  const modelo = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instruccion }] },
      contents: [{ role: "user", parts: [{ text: texto }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: esquema },
    }),
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${await r.text()}`);
  const data = await r.json();
  return JSON.parse(data.candidates[0].content.parts.map((p) => p.text || "").join(""));
}

export const limpiar = (t, max) => String(t ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
