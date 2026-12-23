/* Panel de la dueña: pocos pasos, letras y botones grandes. Usa las funciones de app.js. */
const panel = $("#panel");

const boton = (texto, accion, clase = "") => el("button", { type: "button", className: "boton " + clase, textContent: texto, onclick: accion });
function vista(titulo, ...contenido) {
  panel.replaceChildren(
    el("div", { className: "cabeza" }, el("h2", { textContent: titulo }), boton("✕ Cerrar", () => panel.close(), "suave")),
    ...contenido.filter(Boolean));
}
const aviso = () => el("p", { className: "aviso", role: "status" });

async function abrirPanel() {
  panel.showModal();
  if (!db) return vista("Mi tienda", el("p", { textContent: "Modo demostración: falta conectar Supabase (ver README)." }));
  const { data } = await db.auth.getSession();
  if (data.session) verLista();
  else verLogin();
}
$$('[data-abrir="panel"]').forEach((b) => (b.onclick = abrirPanel));

/* ---------- Ingreso (no hay registro público) ---------- */
function verLogin() {
  const correo = el("input", { className: "campo", type: "email", required: true, autocomplete: "username" });
  const clave = el("input", { className: "campo", type: "password", required: true, autocomplete: "current-password" });
  const msg = aviso();
  const form = el("form", {},
    el("label", {}, "Tu correo", correo),
    el("label", {}, "Tu contraseña", clave),
    el("button", { className: "boton", textContent: "ENTRAR" }), msg);
  form.onsubmit = async (e) => {
    e.preventDefault();
    msg.textContent = "Entrando…";
    const { error } = await db.auth.signInWithPassword({ email: correo.value.trim(), password: clave.value });
    if (error) msg.textContent = "No se pudo entrar. Revisa tu correo y contraseña.";
    else verLista();
  };
  vista("Soy la dueña", form);
}

/* ---------- Lista de prendas ---------- */
async function verLista(mensaje = "") {
  const { data, error } = await db.from("productos").select("*").order("created_at", { ascending: false });
  if (error) return vista("Mis prendas", el("p", { textContent: "No se pudo cargar. Revisa tu internet." }), boton("Intentar otra vez", () => verLista()));
  const msg = aviso();
  msg.textContent = mensaje;
  const cambiar = async (consulta, listo) => {
    const { error } = await consulta;
    if (error) { msg.textContent = "No se pudo guardar. Intenta otra vez."; return; }
    await cargarProductos();
    verLista(listo);
  };
  vista("Mis prendas",
    boton("➕ NUEVA PRENDA", () => verFormulario()), msg,
    ...data.map((p) => el("div", { className: "clay item" },
      el("div", { className: "item-datos" },
        el("img", { src: fotosDe(p)[0] || "", alt: "" }),
        el("span", { textContent: `${p.nombre} — ${soles(p.precio)} — ${p.disponible ? "Disponible" : "AGOTADO"}` })),
      boton("✏️ EDITAR", () => verFormulario(p), "suave"),
      boton(p.disponible ? "MARCAR AGOTADO" : "MARCAR DISPONIBLE", () => cambiar(db.from("productos").update({ disponible: !p.disponible }).eq("id", p.id), "Listo ✔"), "suave"),
      boton("🗑️ BORRAR", () => {
        if (confirm(`¿Seguro que quieres BORRAR "${p.nombre}"?\nNo se puede deshacer.`))
          cambiar(db.from("productos").delete().eq("id", p.id), "Prenda borrada.");
      }, "peligro"))),
    boton("Salir de mi cuenta", async () => { await db.auth.signOut(); panel.close(); }, "suave"));
}

/* ---------- Fotos ---------- */
// Reduce la foto antes de subirla (ahorra datos y espacio)
async function achicar(archivo) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = el("canvas", { width: img.width * k, height: img.height * k });
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82));
}
async function subir(archivo) {
  const nombre = crypto.randomUUID() + ".jpg";
  const bucket = db.storage.from("productos");
  const { error } = await bucket.upload(nombre, await achicar(archivo), { contentType: "image/jpeg" });
  if (error) throw error;
  return bucket.getPublicUrl(nombre).data.publicUrl;
}

/* ---------- Formulario en 4 pasos ---------- */
function verFormulario(p) {
  const campo = (props) => el("input", { className: "campo", ...props });
  const lista = (opciones, actual) => el("select", { className: "campo" },
    ...opciones.map((o) => el("option", { value: o, textContent: o, selected: o === actual })));
  const f = {
    fotos: el("input", { type: "file", accept: "image/*", multiple: true }),
    nombre: campo({ maxLength: 80, value: p?.nombre || "" }),
    precio: campo({ type: "number", min: 1, step: "0.5", inputMode: "decimal", value: p?.precio || "" }),
    categoria: lista(["Vestidos", "Conjuntos", "Polos", "Sandalias"], p?.categoria),
    genero: lista(["Mujer", "Hombre", "Unisex"], p?.genero),
    tallas: ["S", "M", "L", "XL"].map((t) => el("input", { type: "checkbox", value: t, checked: p ? p.tallas?.includes(t) : true })),
    colores: campo({ maxLength: 120, value: (p?.colores || []).join(", "), placeholder: "Ejemplo: vino, blanco" }),
    descripcion: el("textarea", { className: "campo", rows: 3, maxLength: 300, value: p?.descripcion || "" }),
  };
  const msg = aviso();
  const colores = () => f.colores.value.split(",").map((c) => limpiar(c, 30).toLowerCase()).filter(Boolean);

  const ayuda = boton("✦ ESCRIBIR DESCRIPCIÓN POR MÍ", async () => {
    ayuda.disabled = true;
    msg.textContent = "Escribiendo…";
    try {
      const { data } = await db.auth.getSession();
      const r = await fetch("/api/describir", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ nombre: f.nombre.value, categoria: f.categoria.value, colores: colores() }),
      });
      if (!r.ok) throw new Error(r.status);
      f.descripcion.value = (await r.json()).descripcion;
      msg.textContent = "Revisa el texto antes de guardar.";
    } catch {
      msg.textContent = "La IA no respondió. Puedes escribirla tú.";
    }
    ayuda.disabled = false;
  }, "suave");

  const pasos = [
    ["1. Foto", [el("label", {}, "Toma una foto o elígela de tu galería", f.fotos),
      el("p", { textContent: p ? "Si no eliges nada, se quedan las fotos de antes." : "Si hay varios colores, elige una foto por color." })],
      () => (p || f.fotos.files.length ? "" : "Falta la foto.")],
    ["2. Nombre y precio", [el("label", {}, "Nombre", f.nombre), el("label", {}, "Precio en soles", f.precio),
      el("label", {}, "Tipo", f.categoria), el("label", {}, "Para", f.genero)],
      () => (f.nombre.value.trim() && Number(f.precio.value) > 0 ? "" : "Escribe el nombre y el precio.")],
    ["3. Tallas y colores", [el("div", { className: "opciones" }, ...f.tallas.map((c) => el("label", {}, c, c.value))),
      el("label", {}, "Colores (en el mismo orden que las fotos)", f.colores)],
      () => (f.tallas.some((c) => c.checked) ? "" : "Marca al menos una talla.")],
    ["4. Guardar", [el("label", {}, "Descripción (opcional)", f.descripcion), ayuda], () => ""],
  ];

  let n = 0;
  const pintar = () => {
    const [titulo, contenido, revisar] = pasos[n];
    msg.textContent = "";
    const seguir = boton(n === 3 ? "✔ GUARDAR" : "SIGUIENTE ➜", async () => {
      const problema = revisar();
      if (problema) { msg.textContent = problema; return; }
      if (n < 3) { n++; pintar(); return; }
      seguir.disabled = true;
      msg.textContent = "Guardando… espera un momento.";
      try {
        const datos = {
          nombre: limpiar(f.nombre.value, 80), precio: Number(f.precio.value), categoria: f.categoria.value, genero: f.genero.value,
          tallas: f.tallas.filter((c) => c.checked).map((c) => c.value), colores: colores(), descripcion: limpiar(f.descripcion.value, 300),
        };
        if (f.fotos.files.length) {
          const urls = [];
          for (const archivo of f.fotos.files) urls.push(await subir(archivo));
          datos.imagen_url = urls[0];
          datos.imagenes_extra = urls.slice(1);
        }
        const { error } = p ? await db.from("productos").update(datos).eq("id", p.id) : await db.from("productos").insert(datos);
        if (error) throw error;
        await cargarProductos();
        verLista("¡Guardado! ✔");
      } catch (e) {
        console.error(e);
        msg.textContent = "No se pudo guardar. Revisa tu internet e intenta otra vez.";
        seguir.disabled = false;
      }
    });
    vista(titulo, ...contenido, msg, seguir, boton("⬅ Atrás", () => (n ? (n--, pintar()) : verLista()), "suave"));
  };
  pintar();
}
