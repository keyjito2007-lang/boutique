/* Boutique L&R: catálogo, carrito y asistente.
   CONFIGURACIÓN (solo edita las líneas de abajo).
   La clave "anon" es pública y la protegen las políticas RLS.
   NUNCA pegues aquí la "service_role" ni la clave de Gemini. */

// Supabase > Project Settings > API
// Si las dos quedan vacías, la web usa productos.json (demo).
const SUPABASE_URL = "https://vpqppvecnsanqkdfopke.supabase.co"; // <- pega aquí tu SUPABASE_URL
const SUPABASE_ANON_KEY = "sb_publishable_2Nrre--W7kfBBokPhDxLQw_1IgYNf84"; // <- pega aquí tu SUPABASE_ANON_KEY
const WHATSAPP_NUMBER = "51917474413"; // EDITAR: confirmar que este número tenga WhatsApp
const TEXTO_PAGO = "Pago por Yape / Plin al confirmar tu pedido."; // texto editable

const db = SUPABASE_URL && SUPABASE_ANON_KEY ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

/* ---------- Utilidades ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
// Crea elementos sin innerHTML: lo que escribe el usuario nunca se interpreta como código
function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("aria-")) e.setAttribute(k, v);
    else e[k] = v;
  }
  e.append(...hijos.filter((h) => h !== null && h !== false));
  return e;
}
const soles = (n) => "S/ " + Number(n).toFixed(2);
const limpiar = (t, max) => String(t).replace(/[\u0000-\u001f*_~`]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const fotosDe = (p) => [p.imagen_url, ...(p.imagenes_extra || [])].filter(Boolean);
const COLORES = { "azul marino": "#1d2a5b", azul: "#2a4bb0", vino: "#8e1630", rojo: "#c81e2e", blanco: "#ffffff", crema: "#f3e6b3", celeste: "#8ecbf0", gris: "#b8b8bd", coral: "#ff7f66", negro: "#111111", "azul/rojo": "linear-gradient(135deg,#1d2a5b 50%,#c81e2e 50%)", "rojo/blanco": "linear-gradient(135deg,#c81e2e 50%,#fff 50%)", "blanco/rojo": "linear-gradient(135deg,#fff 50%,#c81e2e 50%)" };
const punto = (color) => {
  const s = el("span", { className: "punto", title: color });
  s.style.background = COLORES[color.toLowerCase()] || "#ccc";
  return s;
};

/* ---------- Datos ---------- */
let productos = [];
const filtro = { categoria: "TODO", genero: "" };

async function cargarProductos() {
  try {
    if (db) {
      const { data, error } = await db.from("productos").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      productos = data;
    } else {
      const r = await fetch("productos.json");
      if (!r.ok) throw new Error(r.status);
      productos = await r.json();
    }
    revisarCarrito();
    pintarCatalogo();
  } catch (e) {
    console.error(e);
    $("#estado").textContent = "No pudimos cargar el catálogo. Escríbenos por WhatsApp al +" + WHATSAPP_NUMBER;
  }
}

/* ---------- Catálogo ---------- */
function chips(contenedor, opciones, actual, alElegir) {
  $(contenedor).replaceChildren(...opciones.map(([texto, valor]) =>
    el("button", { type: "button", className: "chip", textContent: texto, "aria-pressed": String(valor === actual), onclick: () => alElegir(valor) })));
}

function tarjeta(p) {
  return el("article", { className: "clay producto" + (p.disponible ? "" : " agotado") },
    el("button", { type: "button", className: "foto", "aria-label": "Ver " + p.nombre, onclick: () => abrirDetalle(p) },
      el("img", { src: fotosDe(p)[0] || "", alt: p.nombre, loading: "lazy" })),
    !p.disponible && el("span", { className: "etiqueta", textContent: "AGOTADO" }),
    el("h3", { textContent: p.nombre }),
    el("div", { className: "puntos" }, ...(p.colores || []).map(punto)),
    el("div", { className: "pie" },
      el("span", { className: "precio", textContent: soles(p.precio) }),
      el("button", { type: "button", className: "boton mas", textContent: "+", disabled: !p.disponible, "aria-label": "Elegir " + p.nombre, onclick: () => abrirDetalle(p) })));
}

function pintarCatalogo() {
  chips("#chips-cat", ["TODO", "VESTIDOS", "CONJUNTOS", "POLOS", "SANDALIAS"].map((c) => [c, c]), filtro.categoria,
    (v) => { filtro.categoria = v; pintarCatalogo(); });
  chips("#chips-genero", [["MUJER", "Mujer"], ["HOMBRE", "Hombre"]], filtro.genero,
    (v) => { filtro.genero = filtro.genero === v ? "" : v; pintarCatalogo(); });
  const q = $("#buscar").value.trim().toLowerCase();
  const lista = productos.filter((p) =>
    (filtro.categoria === "TODO" || p.categoria.toUpperCase() === filtro.categoria) &&
    (!filtro.genero || p.genero === filtro.genero || p.genero === "Unisex") &&
    p.nombre.toLowerCase().includes(q));
  $("#estado").textContent = lista.length ? "" : "No hay prendas con ese filtro.";
  $("#rejilla").replaceChildren(...lista.map(tarjeta));
}

/* ---------- Detalle ---------- */
function abrirDetalle(p) {
  const colores = p.colores || [];
  const fotos = fotosDe(p);
  const eleccion = { talla: "", color: colores[0] || "", cantidad: 1 };
  const galeria = el("div", { className: "galeria" }, ...fotos.map((src) => el("img", { src, alt: p.nombre })));
  const tallas = el("div", { className: "chips" });
  const cols = el("div", { className: "chips" });
  const cantidad = el("b", { textContent: "1" });
  const aviso = el("p", { className: "aviso", role: "status" });
  const tallasDisponibles = p.tallas?.length ? p.tallas : ["Por confirmar"];

  const pintarOpciones = () => {
    tallas.replaceChildren(...tallasDisponibles.map((t) => el("button", { type: "button", className: "chip", textContent: t, "aria-pressed": String(t === eleccion.talla),
      onclick: () => { eleccion.talla = t; aviso.textContent = ""; pintarOpciones(); } })));
    cols.replaceChildren(...colores.map((c, i) => el("button", { type: "button", className: "chip", textContent: c, "aria-pressed": String(c === eleccion.color),
      onclick: () => {
        eleccion.color = c;
        // La foto número i corresponde al color número i
        if (galeria.children[i]) galeria.scrollTo({ left: galeria.children[i].offsetLeft - galeria.offsetLeft, behavior: "smooth" });
        pintarOpciones();
      } })));
  };
  const sumar = (n) => { eleccion.cantidad = Math.min(20, Math.max(1, eleccion.cantidad + n)); cantidad.textContent = eleccion.cantidad; };
  pintarOpciones();

  $("#detalle").replaceChildren(
    el("div", { className: "cabeza" }, el("h2", { textContent: p.nombre }), el("button", { type: "button", className: "boton suave", textContent: "✕", "aria-label": "Cerrar", onclick: () => $("#detalle").close() })),
    galeria,
    el("p", { textContent: p.descripcion || "" }),
    el("p", { className: "precio", textContent: soles(p.precio) }),
    el("b", { textContent: "Talla" }), tallas,
    colores.length ? el("b", { textContent: "Color" }) : null, cols,
    el("div", { className: "chips" },
      el("button", { type: "button", className: "chip", textContent: "−", "aria-label": "Menos", onclick: () => sumar(-1) }), cantidad,
      el("button", { type: "button", className: "chip", textContent: "+", "aria-label": "Más", onclick: () => sumar(1) })),
    aviso,
    el("button", { type: "button", className: "boton", textContent: p.disponible ? "AGREGAR AL CARRITO" : "AGOTADO", disabled: !p.disponible, onclick: () => {
      if (!eleccion.talla) { aviso.textContent = "Primero elige tu talla."; return; }
      agregar(p, eleccion);
      $("#detalle").close();
    } }));
  $("#detalle").showModal();
}

/* ---------- Carrito ---------- */
let carrito = [];
try { carrito = JSON.parse(localStorage.getItem("lr-carrito")) || []; } catch {}

function guardarCarrito() {
  try { localStorage.setItem("lr-carrito", JSON.stringify(carrito)); } catch {}
  const n = carrito.reduce((s, i) => s + i.cantidad, 0);
  $$(".contador").forEach((c) => (c.textContent = n));
}
function agregar(p, { talla, color, cantidad }) {
  const igual = carrito.find((i) => i.id === p.id && i.talla === talla && i.color === color);
  if (igual) igual.cantidad += cantidad;
  else carrito.push({ id: p.id, nombre: p.nombre, precio: Number(p.precio), talla, color, cantidad });
  guardarCarrito();
}
// Actualiza precios y quita lo agotado o borrado
function revisarCarrito() {
  carrito = carrito.flatMap((i) => {
    const p = productos.find((x) => x.id === i.id && x.disponible);
    return p ? [{ ...i, nombre: p.nombre, precio: Number(p.precio) }] : [];
  });
  guardarCarrito();
}
const totalCarrito = () => carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

function pintarCarrito() {
  const boton = (texto, etiqueta, accion) => el("button", { type: "button", className: "chip", textContent: texto, "aria-label": etiqueta,
    onclick: () => { accion(); guardarCarrito(); pintarCarrito(); } });
  $("#items").replaceChildren(...(carrito.length ? carrito.map((i) => el("div", { className: "clay linea" },
    el("span", { textContent: `${i.nombre} · ${i.talla}${i.color ? " · " + i.color : ""} · ${soles(i.precio)}` }),
    boton("−", "Menos", () => { if (--i.cantidad < 1) carrito.splice(carrito.indexOf(i), 1); }),
    el("b", { textContent: i.cantidad }),
    boton("+", "Más", () => i.cantidad++),
    boton("Quitar", "Quitar prenda", () => carrito.splice(carrito.indexOf(i), 1)))) : [el("p", { textContent: "Tu carrito está vacío." })]));
  $("#total").textContent = soles(totalCarrito());
  $("#pedido").hidden = !carrito.length;
}

$("#pedido").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = limpiar(e.target.nombre.value, 60);
  const nota = limpiar(e.target.nota.value, 200);
  if (!nombre) return e.target.nombre.focus();
  const mensaje = ["Hola, quiero hacer un pedido:",
    ...carrito.map((i) => `• ${i.cantidad} x ${i.nombre}, talla ${i.talla}${i.color ? ", color " + i.color : ""}: ${soles(i.precio * i.cantidad)}`),
    "Total: " + soles(totalCarrito()), "Nombre: " + nombre, nota && "Nota: " + nota].filter(Boolean).join("\n");
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
});

/* ---------- Asistente ---------- */
$("#form-ia").addEventListener("submit", async (e) => {
  e.preventDefault();
  const consulta = limpiar($("#consulta").value, 300);
  if (!consulta) return;
  const boton = $("#form-ia .boton");
  boton.disabled = true;
  $("#respuesta").textContent = "Pensando…";
  $("#recomendados").replaceChildren();
  try {
    const r = await fetch("/api/asistente-estilo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ consulta }) });
    if (!r.ok) throw new Error(r.status);
    const { mensaje, ids } = await r.json();
    $("#respuesta").textContent = mensaje;
    $("#recomendados").replaceChildren(...ids.map((id) => productos.find((p) => p.id === id && p.disponible)).filter(Boolean).map(tarjeta));
  } catch {
    $("#respuesta").textContent = "El asistente no está disponible ahora. Puedes ver el catálogo o escribirnos por WhatsApp.";
  }
  boton.disabled = false;
});
$$("#rapidos .chip").forEach((b) => (b.onclick = () => { $("#consulta").value = b.textContent.toLowerCase(); $("#form-ia").requestSubmit(); }));

/* ---------- Inicio ---------- */
$("#buscar").addEventListener("input", pintarCatalogo);
$$(".cat").forEach((b) => (b.onclick = () => { filtro.categoria = b.dataset.cat.toUpperCase(); filtro.genero = ""; pintarCatalogo(); $("#catalogo").scrollIntoView(); }));
$$('[data-abrir="carrito"]').forEach((b) => (b.onclick = () => { pintarCarrito(); $("#carrito").showModal(); }));
$("[data-cerrar]").onclick = () => $("#carrito").close();
$("#texto-pago").textContent = TEXTO_PAGO;

// Logo: usa img/logo.png si existe; si no, queda el nombre como logo provisional
const logo = new Image();
logo.onload = () => $$(".logo-hueco").forEach((h) => h.append(el("img", { src: logo.src, alt: "Logo de Boutique L&R" })));
logo.src = "img/logo.png";

guardarCarrito();
cargarProductos();
