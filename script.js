/* ============================================================
   TechStock — Práctica N°03 JavaScript Avanzado
   Lógica de: productos, login, carrito con cupones de descuento y CRUD
   Persistencia: localStorage (simula base de datos)
   ============================================================ */

/* ---------------------------------------------------------
   0. CONFIGURACIÓN GENERAL
--------------------------------------------------------- */
const DB_KEY          = 'ts_productos';
const DB_VERSION_KEY   = 'ts_db_version';
const DB_VERSION       = 12; // subimos versión de nuevo: se agregó el campo "marca" a los productos
const CART_KEY         = 'ts_carrito';
const SESSION_KEY      = 'ts_sesion';

// Credenciales del administrador (login Página 2)
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'Admin123'; // sensible a mayúsculas/minúsculas

// ---- Cupones de descuento (reemplazan a los 2 descuentos automáticos anteriores) ----
// El administrador registra/elimina cupones (código + porcentaje LIBRE + monto mínimo
// de compra) desde el Panel 3. El cliente escribe el código manualmente en el carrito
// (Página 1) y presiona "Aplicar"; si su compra no llega al monto mínimo, se le avisa.
const CUPONES_KEY         = 'ts_cupones';
const CUPONES_VERSION_KEY = 'ts_cupones_version';
const CUPONES_VERSION     = 2; // v2: se agregó "montoMinimo" (compra mínima requerida) a cada cupón
const CUPON_APLICADO_KEY  = 'ts_cupon_aplicado'; // guarda el código del cupón que el cliente tiene activo

// Cupones semilla: 3 códigos de ejemplo, cada uno con su propio monto mínimo de compra
// (el admin puede agregar más con el porcentaje y monto mínimo que quiera, o eliminarlos)
const CUPONES_SEMILLA = [
  { codigo: 'CUPON01', porcentaje: 0.10, montoMinimo: 100 },
  { codigo: 'CUPON02', porcentaje: 0.20, montoMinimo: 300 },
  { codigo: 'CUPON03', porcentaje: 0.30, montoMinimo: 500 },
];

/* ---------------------------------------------------------
   1. CATEGORÍAS Y PRODUCTOS SEMILLA
   12 productos, código y nombre únicos, agrupados en 4 categorías de 3 c/u
--------------------------------------------------------- */
const CATEGORIAS = [
  { id: 'perifericos',      label: 'Periféricos' },
  { id: 'audio',            label: 'Audio y Video' },
  { id: 'almacenamiento',   label: 'Almacenamiento' },
  { id: 'monitores',        label: 'Monitores y Accesorios' },
];

function nombreCategoria(id){
  return (CATEGORIAS.find(c => c.id === id) || {}).label || 'Sin categoría';
}

/* Para ponerle una imagen REAL a un producto semilla (de los 12 que ya existen):
   1) Crea una carpeta "img" al lado de tus archivos .html y guarda ahí tus fotos
      (ej. img/mouse.jpg).
   2) En el producto que quieras, escribe la ruta dentro de "imagen", por ejemplo:
        imagen: 'img/mouse.jpg'
   3) Si lo dejas como '' (vacío), el sistema sigue generando el ícono de color
      automático, como hasta ahora.
   4) IMPORTANTE: como los productos ya están guardados en localStorage, un cambio
      aquí en el código no se ve reflejado solo. Por eso subimos DB_VERSION más abajo:
      eso fuerza a que se vuelva a "sembrar" la base de datos con tus imágenes nuevas
      (ojo: esto también borra productos de prueba que hayas creado desde el admin). */
const PRODUCTOS_SEMILLA = [
  // Periféricos
  { codigo: 'COD-001', nombre: 'Mouse M190 Blue',             marca: 'Logitech',    precio: 54.90,  color: '#5B8CFF', categoria: 'perifericos', imagen: 'img/COD-001.webp' },
  { codigo: 'COD-002', nombre: 'Teclado Mecánico Chroma',     marca: 'Razer',       precio: 489.90, color: '#FF7A45', categoria: 'perifericos', imagen: 'img/COD-002.webp' },
  { codigo: 'COD-009', nombre: 'Mousepad Gamer POWERPLAY',    marca: 'Logitech g',  precio: 719.90, color: '#8C9EFF', categoria: 'perifericos', imagen: 'img/COD-009.webp' },
  // Audio y Video
  { codigo: 'COD-004', nombre: 'Audífonos Bluetooth Crossky', marca: 'qcy',         precio: 89.90,  color: '#B98BFF', categoria: 'audio', imagen: 'img/COD-004.webp' },
  { codigo: 'COD-005', nombre: 'Webcam Full HD 1080p',        marca: 'Logitech',    precio: 159.00, color: '#FF5D6C', categoria: 'audio', imagen: 'img/COD-005.webp' },
  { codigo: 'COD-008', nombre: 'Parlante Portátil',           marca: 'Sony',        precio: 479.00, color: '#6BE39A', categoria: 'audio', imagen: 'img/COD-008.webp' },
  // Almacenamiento
  { codigo: 'COD-006', nombre: 'Disco SSD 480GB',             marca: 'Toshiba',     precio: 149.90, color: '#3FC1E8', categoria: 'almacenamiento', imagen: 'img/COD-006.webp' },
  { codigo: 'COD-007', nombre: 'Tarjeta SD Sandisk 32 GB',    marca: 'Sandisk',     precio: 99.00,  color: '#FFD166', categoria: 'almacenamiento', imagen: 'img/COD-007.webp' },
  { codigo: 'COD-011', nombre: 'Adaptador USB-C a HDMI',      marca: 'Ugreen',      precio: 69.00,  color: '#7DE0D3', categoria: 'almacenamiento', imagen: 'img/COD-011.webp' },
  // Monitores y Accesorios
  { codigo: 'COD-003', nombre: 'Monitor LED 24 Pulgadas',     marca: 'Acer',        precio: 599.00, color: '#33D69F', categoria: 'monitores', imagen: 'img/COD-003.webp' },
  { codigo: 'COD-010', nombre: 'Monitor Asus 27" Full HD',    marca: 'Asus',        precio: 540.00, color: '#FF9E7A', categoria: 'monitores', imagen:'img/COD-010.webp' },
  { codigo: 'COD-012', nombre: 'Cargador Rápido 20W',         marca: 'Kuzler',      precio: 54.90,  color: '#FFB2C7', categoria: 'monitores', imagen: 'img/COD-012.webp' },
];

/* Genera una imagen de producto en SVG (data URI) — sin depender de internet */
function generarImagen(nombre, color){
  const inicial = (nombre.trim()[0] || '?').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220">
    <rect width="300" height="220" fill="${color}22"/>
    <rect x="0" y="0" width="300" height="220" fill="none" stroke="${color}55" stroke-width="2"/>
    <circle cx="150" cy="100" r="46" fill="${color}"/>
    <text x="150" y="118" font-family="Arial" font-size="46" font-weight="700" fill="#0F1327" text-anchor="middle">${inicial}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

/* ---------------------------------------------------------
   2. CAPA DE DATOS — PRODUCTOS
--------------------------------------------------------- */
function inicializarProductos(){
  const versionGuardada = localStorage.getItem(DB_VERSION_KEY);
  if (!localStorage.getItem(DB_KEY) || versionGuardada !== String(DB_VERSION)){
    const productos = PRODUCTOS_SEMILLA.map((p, i) => ({
      id: i + 1,
      codigo: p.codigo,
      nombre: p.nombre,
      marca: p.marca || '',
      precio: p.precio,
      categoria: p.categoria,
      imagen: p.imagen ? p.imagen : generarImagen(p.nombre, p.color),
      activo: true, // habilitado por defecto: se muestra en el catálogo
      eliminado: false, // no eliminado por defecto
    }));
    localStorage.setItem(DB_KEY, JSON.stringify(productos));
    localStorage.setItem(DB_VERSION_KEY, String(DB_VERSION));
  }
}

function obtenerProductos(){
  return JSON.parse(localStorage.getItem(DB_KEY) || '[]');
}

function guardarProductos(lista){
  localStorage.setItem(DB_KEY, JSON.stringify(lista));
}

function siguienteId(lista){
  return lista.reduce((max, p) => Math.max(max, p.id), 0) + 1;
}

/* Unicidad EXACTA (case-sensitive) de código y nombre, tal como pidió el profesor */
function existeDuplicado(campo, valor, idExcluir = null){
  return obtenerProductos().some(p => p[campo] === valor && p.id !== idExcluir);
}

function registrarProducto({ codigo, nombre, marca, precio, categoria, imagen }){
  const lista = obtenerProductos();
  const nuevo = {
    id: siguienteId(lista),
    codigo, nombre, marca, precio: Number(precio), categoria,
    imagen: imagen || generarImagen(nombre, '#5B8CFF'),
    activo: true, // los productos nuevos nacen habilitados (visibles en el catálogo)
    eliminado: false,
  };
  lista.push(nuevo);
  guardarProductos(lista);
  return nuevo;
}

/* Un producto se considera HABILITADO salvo que su campo "activo" sea explícitamente
   false. Así, los productos ya guardados en localStorage antes de esta funcionalidad
   (que no tienen el campo "activo") siguen mostrándose con normalidad. */
function productoEstaActivo(p){
  return p.activo !== false;
}

/* Un producto "eliminado" (baja definitiva desde el botón Eliminar) NO se borra de
   verdad de los datos: se marca como eliminado para poder restaurarlo si fue un
   error. Deja de mostrarse en el catálogo de clientes en cualquier caso. */
function productoEstaEliminado(p){
  return p.eliminado === true;
}

/* Lista de productos que SÍ deben verse en el catálogo público (Página 1):
   ni inhabilitados ni eliminados */
function obtenerProductosActivos(){
  return obtenerProductos().filter(p => productoEstaActivo(p) && !productoEstaEliminado(p));
}

/* Alterna el estado de un producto entre habilitado/inhabilitado ("dar de baja" /
   "activar"). Al inhabilitarlo, deja de mostrarse en el catálogo de clientes,
   pero sigue existiendo en el panel de administrador para poder reactivarlo. */
function toggleEstadoProducto(id){
  const lista = obtenerProductos();
  const idx = lista.findIndex(p => p.id === id);
  if (idx === -1) return null;
  lista[idx] = { ...lista[idx], activo: !productoEstaActivo(lista[idx]) };
  guardarProductos(lista);
  return lista[idx];
}

function modificarProducto(id, cambios){
  const lista = obtenerProductos();
  const idx = lista.findIndex(p => p.id === id);
  if (idx === -1) return false;
  lista[idx] = { ...lista[idx], ...cambios, precio: Number(cambios.precio ?? lista[idx].precio) };
  guardarProductos(lista);
  return true;
}

/* "Eliminar" ya NO borra el producto de los datos: lo marca como eliminado.
   Así se puede restaurar con el botón "Restaurar" si fue un error. El producto
   eliminado deja de mostrarse en el catálogo de clientes, pero sigue apareciendo
   (en gris) en la tabla del admin. */
function eliminarProducto(id){
  const lista = obtenerProductos();
  const idx = lista.findIndex(p => p.id === id);
  if (idx === -1) return null;
  lista[idx] = { ...lista[idx], eliminado: true };
  guardarProductos(lista);
  return lista[idx];
}

/* Deshace la eliminación de un producto: vuelve a aparecer con normalidad en la
   tabla del admin. Nota: no cambia su estado habilitado/inhabilitado anterior,
   así que si estaba inhabilitado antes de eliminarse, sigue inhabilitado. */
function restaurarProducto(id){
  const lista = obtenerProductos();
  const idx = lista.findIndex(p => p.id === id);
  if (idx === -1) return null;
  lista[idx] = { ...lista[idx], eliminado: false };
  guardarProductos(lista);
  return lista[idx];
}

function buscarProductosEstatico(termino){
  // Búsqueda del ADMINISTRADOR: por nombre o por código
  if (!termino) return obtenerProductos();
  const t = termino.toLowerCase();
  return obtenerProductos().filter(p =>
    p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().includes(t) || (p.marca || '').toLowerCase().includes(t)
  );
}

function buscarProductosPorNombre(termino){
  // Búsqueda del CATÁLOGO (clientes): solo por nombre, y solo productos habilitados
  if (!termino) return obtenerProductosActivos();
  const t = termino.toLowerCase();
  return obtenerProductosActivos().filter(p => p.nombre.toLowerCase().includes(t));
}

function filtrarPorCategoria(lista, categoriaId){
  if (!categoriaId || categoriaId === 'todos') return lista;
  return lista.filter(p => p.categoria === categoriaId);
}

/* Búsqueda ESTÁTICA del catálogo: filtro por rango de precio.
   A diferencia del buscador por nombre (que filtra apenas escribes, "dinámico"),
   este filtro solo se aplica cuando el usuario presiona el botón "Aplicar filtro". */
function filtrarPorPrecio(lista, min, max){
  return lista.filter(p => {
    if (min !== null && p.precio < min) return false;
    if (max !== null && p.precio > max) return false;
    return true;
  });
}

/* ---------------------------------------------------------
   2.1 CAPA DE DATOS — CUPONES DE DESCUENTO
--------------------------------------------------------- */
function inicializarCupones(){
  const versionGuardada = localStorage.getItem(CUPONES_VERSION_KEY);
  if (!localStorage.getItem(CUPONES_KEY) || versionGuardada !== String(CUPONES_VERSION)){
    localStorage.setItem(CUPONES_KEY, JSON.stringify(CUPONES_SEMILLA));
    localStorage.setItem(CUPONES_VERSION_KEY, String(CUPONES_VERSION));
  }
}

function obtenerCupones(){
  return JSON.parse(localStorage.getItem(CUPONES_KEY) || '[]');
}

function guardarCupones(lista){
  localStorage.setItem(CUPONES_KEY, JSON.stringify(lista));
}

function existeCupon(codigo){
  return obtenerCupones().some(c => c.codigo === codigo);
}

function registrarCupon({ codigo, porcentaje, montoMinimo }){
  const lista = obtenerCupones();
  lista.push({ codigo, porcentaje: Number(porcentaje), montoMinimo: Number(montoMinimo) || 0 });
  guardarCupones(lista);
}

/* Elimina un cupón del catálogo del admin. Si un cliente lo tenía aplicado en su
   carrito, se lo retiramos también en ese mismo momento (ver storage event para
   que esto se refleje en tiempo real si el cliente está en otra pestaña). */
function eliminarCupon(codigo){
  guardarCupones(obtenerCupones().filter(c => c.codigo !== codigo));
  if (obtenerCuponAplicado() === codigo) quitarCupon();
}

/* Código del cupón que el cliente tiene activo en su carrito ahora mismo (o null) */
function obtenerCuponAplicado(){
  return localStorage.getItem(CUPON_APLICADO_KEY) || null;
}

/* Intenta aplicar un cupón por su código, validando también el monto mínimo de
   compra que exige ese cupón en particular. Devuelve siempre un objeto:
     { ok:true,  cupon }                                    → se aplicó con éxito
     { ok:false, razon:'no_existe' }                        → el código no existe
     { ok:false, razon:'monto_insuficiente', cupon, faltante } → aún no llega al mínimo */
function aplicarCupon(codigoIngresado, subtotalActual){
  const codigo = (codigoIngresado || '').trim().toUpperCase();
  const cupon = obtenerCupones().find(c => c.codigo.toUpperCase() === codigo);
  if (!cupon) return { ok: false, razon: 'no_existe' };

  const minimo = cupon.montoMinimo || 0;
  if (subtotalActual < minimo){
    return { ok: false, razon: 'monto_insuficiente', cupon, faltante: minimo - subtotalActual };
  }

  localStorage.setItem(CUPON_APLICADO_KEY, cupon.codigo);
  return { ok: true, cupon };
}

function quitarCupon(){
  localStorage.removeItem(CUPON_APLICADO_KEY);
}

/* Revisa si el cupón activo del carrito sigue siendo válido (existe y la compra
   sigue llegando a su monto mínimo). Si ya no lo es, lo retira y avisa con un toast.
   Se llama antes de pintar el carrito, así funciona en cualquier escenario: el admin
   eliminó el cupón, el cliente bajó cantidades, o cambió el precio de un producto. */
function sincronizarCuponConCarrito(){
  const codigoActivo = obtenerCuponAplicado();
  if (!codigoActivo) return;

  const cupon = obtenerCupones().find(c => c.codigo === codigoActivo);
  if (!cupon){
    quitarCupon();
    mostrarToast('El cupón que tenías aplicado ya no está disponible y fue retirado', 'err');
    return;
  }

  const subtotal = obtenerCarritoDetallado().reduce((s, i) => s + i.cantidad * i.precio, 0);
  const minimo = cupon.montoMinimo || 0;
  if (subtotal < minimo){
    quitarCupon();
    mostrarToast(`Tu compra ya no llega al mínimo de ${formatoMoneda(minimo)} que pide el cupón ${cupon.codigo}. Se retiró del carrito.`, 'err');
  }
}

/* ---------------------------------------------------------
   3. CAPA DE DATOS — CARRITO DE COMPRAS
--------------------------------------------------------- */
function obtenerCarrito(){
  return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
}

function guardarCarrito(carrito){
  localStorage.setItem(CART_KEY, JSON.stringify(carrito));
  actualizarContadorCarrito();
  sincronizarCuponConCarrito(); // por si el cambio de cantidad deja la compra por debajo del mínimo del cupón activo
  // Si el drawer del carrito existe en esta página, lo refrescamos al instante
  if (document.getElementById('cartItems')) renderizarCarrito();
}

function agregarAlCarrito(idProducto){
  const producto = obtenerProductos().find(p => p.id === idProducto);
  if (!producto) return;
  const carrito = obtenerCarrito();
  const item = carrito.find(i => i.id === idProducto);
  if (item) item.cantidad += 1;
  else carrito.push({ id: producto.id, cantidad: 1 }); // solo referencia + cantidad, sin "congelar" el precio
  guardarCarrito(carrito);
  mostrarToast(`"${producto.nombre}" añadido al carrito`, 'ok');
}

/* Une el carrito (id + cantidad) con los datos ACTUALES del producto.
   Así, si el administrador cambia un precio, el cliente lo ve reflejado
   de inmediato la próxima vez que se calcula o se muestra el carrito.
   Si un producto fue eliminado por el admin, se retira solo del carrito. */
function obtenerCarritoDetallado(){
  const productos = obtenerProductos();
  const carritoRaw = obtenerCarrito();
  const detallado = [];
  const idsNoDisponibles = [];

  carritoRaw.forEach(item => {
    const p = productos.find(p => p.id === item.id && productoEstaActivo(p) && !productoEstaEliminado(p));
    if (p){
      detallado.push({ id: p.id, codigo: p.codigo, nombre: p.nombre, precio: p.precio, imagen: p.imagen, cantidad: item.cantidad });
    } else {
      idsNoDisponibles.push(item.id);
    }
  });

  if (idsNoDisponibles.length){
    localStorage.setItem(CART_KEY, JSON.stringify(carritoRaw.filter(i => !idsNoDisponibles.includes(i.id))));
    mostrarToast('Un producto de tu carrito ya no está disponible y fue retirado', 'err');
  }

  return detallado;
}

function cambiarCantidad(idProducto, delta){
  const carrito = obtenerCarrito();
  const item = carrito.find(i => i.id === idProducto);
  if (!item) return;
  item.cantidad += delta;
  const carritoFinal = item.cantidad <= 0 ? carrito.filter(i => i.id !== idProducto) : carrito;
  guardarCarrito(carritoFinal);
}

function quitarDelCarrito(idProducto){
  guardarCarrito(obtenerCarrito().filter(i => i.id !== idProducto));
}

/* Cálculo de totales + descuento por cupón manual (aplicado por el cliente).
   Solo se concede el descuento si el cupón sigue existiendo Y el subtotal actual
   llega a su monto mínimo; esta función es de solo lectura (no borra nada),
   la limpieza real (con aviso al cliente) la hace sincronizarCuponConCarrito(). */
function calcularTotales(){
  const carrito = obtenerCarritoDetallado();
  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);
  const subtotal = carrito.reduce((s, i) => s + i.cantidad * i.precio, 0);

  let porcentaje = 0;
  let cuponAplicado = null; // objeto { codigo, porcentaje, montoMinimo } o null
  const codigoActivo = obtenerCuponAplicado();

  if (codigoActivo){
    const cupon = obtenerCupones().find(c => c.codigo === codigoActivo);
    if (cupon && subtotal >= (cupon.montoMinimo || 0)){
      cuponAplicado = cupon;
      porcentaje = cupon.porcentaje;
    }
  }

  const montoDescuento = subtotal * porcentaje;
  const total = subtotal - montoDescuento;

  return { carrito, unidades, subtotal, cuponAplicado, porcentaje, montoDescuento, total };
}

function vaciarCarrito(){
  guardarCarrito([]);
}

/* ---------------------------------------------------------
   4. AUTENTICACIÓN (Página 2 → login → Página 3 admin)
--------------------------------------------------------- */
function iniciarSesion(usuario, password){
  const ok = usuario === ADMIN_USER && password === ADMIN_PASS; // comparación estricta (case-sensitive)
  if (ok) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ usuario, ts: Date.now() }));
  return ok;
}

function haySesionActiva(){
  return !!sessionStorage.getItem(SESSION_KEY);
}

function cerrarSesion(){
  sessionStorage.removeItem(SESSION_KEY);
  const overlay = document.getElementById('logoutOverlay');
  if (overlay){
    overlay.classList.add('show');
    setTimeout(() => { window.location.href = 'login.html'; }, 700);
  } else {
    window.location.href = 'login.html';
  }
}

function requerirSesion(){
  if (!haySesionActiva()) window.location.href = 'login.html';
}

/* ---------------------------------------------------------
   5. UTILIDADES DE INTERFAZ
--------------------------------------------------------- */
function formatoMoneda(n){
  return 'S/ ' + Number(n).toFixed(2);
}

function mostrarToast(mensaje, tipo = 'ok'){
  let toast = document.querySelector('.toast');
  if (!toast){
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<span class="dot2"></span><span class="msg"></span>';
    document.body.appendChild(toast);
  }
  toast.className = `toast show ${tipo}`;
  toast.querySelector('.msg').textContent = mensaje;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function actualizarContadorCarrito(){
  const el = document.getElementById('cartCount');
  if (!el) return;
  const total = obtenerCarrito().reduce((s, i) => s + i.cantidad, 0);
  el.textContent = total;
}

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

/* ---------------------------------------------------------
   6. RENDER — PÁGINA 1: PRODUCTOS
--------------------------------------------------------- */
/* Estado de filtros del catálogo (Página 1) */
let categoriaSeleccionada = 'todos';
let terminoBusquedaCatalogo = '';
let filtroPrecioMinActivo = null; // null = sin filtro de precio
let filtroPrecioMaxActivo = null;

function tarjetaProductoHTML(p){
  return `
    <article class="card-product">
      <div class="thumb"><img src="${p.imagen}" alt="${escapeHtml(p.nombre)}"></div>
      <div class="body">
        ${p.marca ? `<span class="brand">${escapeHtml(p.marca)}</span>` : ''}
        <span class="code">${escapeHtml(p.codigo)}</span>
        <h3 class="name">${escapeHtml(p.nombre)}</h3>
        <span class="price">${formatoMoneda(p.precio)}</span>
        <button class="btn btn-primary add-btn" data-add="${p.id}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          Añadir
        </button>
      </div>
    </article>
  `;
}

function activarBotonesAgregar(cont){
  cont.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => agregarAlCarrito(Number(btn.dataset.add)));
  });
}

/* Vista plana: se usa cuando hay búsqueda por nombre o una categoría específica activa */
function renderizarProductos(lista){
  const cont = document.getElementById('gridProductos');
  if (!cont) return;
  if (lista.length === 0){
    cont.innerHTML = '<div class="empty-note">No se encontraron productos con ese criterio.</div>';
    return;
  }
  cont.innerHTML = lista.map(tarjetaProductoHTML).join('');
  activarBotonesAgregar(cont);
}

/* Vista agrupada: catálogo ordenado por categorías (4 secciones de 3 productos) */
function renderizarProductosAgrupados(){
  const cont = document.getElementById('gridProductos');
  if (!cont) return;
  const todos = obtenerProductosActivos();

  const secciones = CATEGORIAS.map(cat => {
    const items = todos.filter(p => p.categoria === cat.id);
    if (items.length === 0) return '';
    return `
      <section class="category-section">
        <div class="category-heading">
          <h2>${escapeHtml(cat.label)}</h2>
          <span class="chip">${items.length} producto${items.length !== 1 ? 's' : ''}</span>
        </div>
        <div class="grid-products">${items.map(tarjetaProductoHTML).join('')}</div>
      </section>
    `;
  }).join('');

  cont.innerHTML = secciones || '<div class="empty-note">No hay productos registrados.</div>';
  cont.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => agregarAlCarrito(Number(btn.dataset.add)));
  });
}

/* Selecciona una categoría del catálogo y sincroniza el estado visual de los
   tab-pill del toolbar, sin importar si el cambio vino del toolbar o del footer. */
function seleccionarCategoriaCatalogo(categoriaId){
  categoriaSeleccionada = categoriaId;
  document.querySelectorAll('.tab-pill[data-categoria]').forEach(t => {
    t.classList.toggle('active', t.dataset.categoria === categoriaId);
  });
  aplicarFiltrosCatalogo();
}

/* Punto único que decide qué vista mostrar según los filtros activos */
function aplicarFiltrosCatalogo(){
  const cont = document.getElementById('gridProductos');
  if (!cont) return;

  const hayFiltroPrecio = filtroPrecioMinActivo !== null || filtroPrecioMaxActivo !== null;
  const sinFiltros = !terminoBusquedaCatalogo && categoriaSeleccionada === 'todos' && !hayFiltroPrecio;
  if (sinFiltros){
    cont.classList.remove('grid-products');
    renderizarProductosAgrupados();
    return;
  }

  cont.classList.add('grid-products');
  let lista = terminoBusquedaCatalogo ? buscarProductosPorNombre(terminoBusquedaCatalogo) : obtenerProductosActivos();
  lista = filtrarPorCategoria(lista, categoriaSeleccionada);
  if (hayFiltroPrecio) lista = filtrarPorPrecio(lista, filtroPrecioMinActivo, filtroPrecioMaxActivo);
  renderizarProductos(lista);
}

function renderizarCarrito(){
  const cont = document.getElementById('cartItems');
  const summary = document.getElementById('cartSummary');
  if (!cont || !summary) return;

  sincronizarCuponConCarrito(); // retira el cupón activo si ya no es válido (y avisa por qué)
  const { carrito, subtotal, cuponAplicado, porcentaje, montoDescuento, total } = calcularTotales();

  if (carrito.length === 0){
    cont.innerHTML = '<div class="empty-note">Tu carrito está vacío.</div>';
  } else {
    cont.innerHTML = carrito.map(i => `
      <div class="cart-item">
        <div class="thumb-sm"><img src="${i.imagen}" alt=""></div>
        <div class="info">
          <div class="name">${escapeHtml(i.nombre)}</div>
          <div class="code">${escapeHtml(i.codigo)} · ${formatoMoneda(i.precio)}</div>
          <div class="qty-ctrl">
            <button data-menos="${i.id}">−</button>
            <span>${i.cantidad}</span>
            <button data-mas="${i.id}">+</button>
          </div>
        </div>
        <div>
          <div class="line-total">${formatoMoneda(i.precio * i.cantidad)}</div>
          <button class="remove-x" data-quitar="${i.id}">Quitar</button>
        </div>
      </div>
    `).join('');

    cont.querySelectorAll('[data-mas]').forEach(b => b.addEventListener('click', () => cambiarCantidad(Number(b.dataset.mas), 1)));
    cont.querySelectorAll('[data-menos]').forEach(b => b.addEventListener('click', () => cambiarCantidad(Number(b.dataset.menos), -1)));
    cont.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => quitarDelCarrito(Number(b.dataset.quitar))));
  }

  // Mensaje/estado del cupón, justo debajo del cuadro de "código + Aplicar"
  const cuponMsg = document.getElementById('cuponMsg');
  if (cuponMsg){
    if (cuponAplicado){
      cuponMsg.innerHTML = `
        <div class="coupon-applied">
          <span>Cupón <b>${escapeHtml(cuponAplicado.codigo)}</b> aplicado: ${Math.round(porcentaje*100)}% de descuento</span>
          <button type="button" id="btnQuitarCupon">Quitar</button>
        </div>`;
      document.getElementById('btnQuitarCupon')?.addEventListener('click', () => {
        quitarCupon();
        renderizarCarrito();
        mostrarToast('Cupón retirado', 'ok');
      });
    } else {
      // Sin cupón aplicado: ya no listamos los cupones aquí (ver botón "Cupones disponibles" arriba)
      cuponMsg.innerHTML = '';
    }
  }

  const notaDescuento = cuponAplicado
    ? `<div class="discount-note">Descuento por <b>cupón ${escapeHtml(cuponAplicado.codigo)}</b> aplicado (${Math.round(porcentaje*100)}%).</div>`
    : `<div class="discount-note">Sin cupón aplicado · Revisa "Cupones disponibles" arriba y escribe el código aquí.</div>`;

  summary.innerHTML = `
    ${notaDescuento}
    <div class="sum-row"><span>Subtotal</span><span>${formatoMoneda(subtotal)}</span></div>
    <div class="sum-row discount"><span>Descuento (${cuponAplicado ? Math.round(porcentaje*100) : 0}%)</span><span>− ${formatoMoneda(montoDescuento)}</span></div>
    <div class="sum-row total"><span>Total a pagar</span><span>${formatoMoneda(total)}</span></div>
  `;
  actualizarContadorCarrito();
}

/* ---------------------------------------------------------
   6.1 RENDER — PÁGINA 1: MODAL "CUPONES DISPONIBLES" (topbar)
--------------------------------------------------------- */
function renderizarCuponesModal(){
  const cont = document.getElementById('cuponesModalBody');
  if (!cont) return;
  const cupones = obtenerCupones();
  if (cupones.length === 0){
    cont.innerHTML = '<div class="empty-note">No hay cupones disponibles por el momento.</div>';
    return;
  }
  cont.innerHTML = cupones.map(c => `
    <div class="coupon-card">
      <div class="info">
        <span class="code">${escapeHtml(c.codigo)}</span>
        <span class="min">Compra mínima: ${formatoMoneda(c.montoMinimo || 0)}</span>
      </div>
      <span class="pct">${Math.round(c.porcentaje * 100)}% dscto.</span>
    </div>
  `).join('');
}

/* ---------------------------------------------------------
   7. RENDER — PÁGINA 3: ADMINISTRADOR (CRUD)
--------------------------------------------------------- */
let productoEditandoId = null;
let imagenSeleccionadaBase64 = null; // imagen nueva elegida en el formulario (null = no se cambió)

/* Convierte el archivo elegido en el <input type="file"> a base64, para poder
   guardarlo como cualquier otro dato dentro del producto en localStorage. */
function leerImagenComoBase64(archivo){
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = reject;
    lector.readAsDataURL(archivo);
  });
}

function mostrarPreviewImagen(src){
  const img = document.getElementById('previewImagen');
  const placeholder = document.getElementById('previewImagenPlaceholder');
  if (!img) return;
  if (src){
    img.src = src;
    img.style.display = 'block';
    if (placeholder) placeholder.style.display = 'none';
  } else {
    img.style.display = 'none';
    img.src = '';
    if (placeholder) placeholder.style.display = 'block';
  }
}

function renderizarTablaAdmin(lista){
  const tbody = document.getElementById('tablaAdminBody');
  if (!tbody) return;
  if (lista.length === 0){
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--ink-dim); padding:2rem;">Sin productos registrados.</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(p => {
    const eliminado = productoEstaEliminado(p);
    const activo = productoEstaActivo(p);

    // Producto eliminado: fila en gris, solo se puede restaurar
    if (eliminado){
      return `
      <tr class="row-eliminado">
        <td><img class="thumb-cell" src="${p.imagen}" alt=""></td>
        <td><span class="chip">${escapeHtml(p.codigo)}</span></td>
        <td>${escapeHtml(p.nombre)}</td>
        <td>${escapeHtml(p.marca || '—')}</td>
        <td><span class="badge-ok">${escapeHtml(nombreCategoria(p.categoria))}</span></td>
        <td>${formatoMoneda(p.precio)}</td>
        <td><span class="badge-neutral">Eliminado</span></td>
        <td>
          <div class="row-actions">
            <button class="btn btn-restore btn-sm" data-restaurar="${p.id}">Restaurar</button>
          </div>
        </td>
      </tr>
    `;
    }

    return `
    <tr>
      <td><img class="thumb-cell" src="${p.imagen}" alt=""></td>
      <td><span class="chip">${escapeHtml(p.codigo)}</span></td>
      <td>${escapeHtml(p.nombre)}</td>
      <td>${escapeHtml(p.marca || '—')}</td>
      <td><span class="badge-ok">${escapeHtml(nombreCategoria(p.categoria))}</span></td>
      <td>${formatoMoneda(p.precio)}</td>
      <td><span class="${activo ? 'badge-ok' : 'badge-off'}">${activo ? 'Habilitado' : 'Inhabilitado'}</span></td>
      <td>
        <div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-editar="${p.id}">Editar</button>
          <button class="btn ${activo ? 'btn-warn' : 'btn-ok'} btn-sm" data-toggle-estado="${p.id}">${activo ? 'Dar de baja' : 'Activar'}</button>
          <button class="btn btn-danger btn-sm" data-eliminar="${p.id}">Eliminar</button>
        </div>
      </td>
    </tr>
  `;
  }).join('');

  tbody.querySelectorAll('[data-editar]').forEach(b => b.addEventListener('click', () => cargarProductoEnFormulario(Number(b.dataset.editar))));
  tbody.querySelectorAll('[data-eliminar]').forEach(b => b.addEventListener('click', () => confirmarEliminar(Number(b.dataset.eliminar))));
  tbody.querySelectorAll('[data-toggle-estado]').forEach(b => b.addEventListener('click', () => manejarToggleEstado(Number(b.dataset.toggleEstado))));
  tbody.querySelectorAll('[data-restaurar]').forEach(b => b.addEventListener('click', () => manejarRestaurar(Number(b.dataset.restaurar))));
}

/* Da de baja o reactiva un producto. A diferencia de "Eliminar" (irreversible), esta
   acción se puede revertir con un solo clic, así que actúa directo y avisa con un
   toast, sin pedir confirmación previa. */
function manejarToggleEstado(id){
  const actualizado = toggleEstadoProducto(id);
  if (!actualizado) return;
  mostrarToast(
    productoEstaActivo(actualizado)
      ? `Producto "${actualizado.codigo}" ya habilitado`
      : `Producto "${actualizado.codigo}" se ha dado de baja`,
    productoEstaActivo(actualizado) ? 'ok' : 'err'
  );
  refrescarAdmin(document.getElementById('buscadorAdmin') ? document.getElementById('buscadorAdmin').value : '');
}

/* Restaura un producto que había sido eliminado (deshace el "Eliminar") */
function manejarRestaurar(id){
  const actualizado = restaurarProducto(id);
  if (!actualizado) return;
  mostrarToast(`Producto "${actualizado.codigo}" restaurado correctamente`, 'ok');
  refrescarAdmin(document.getElementById('buscadorAdmin') ? document.getElementById('buscadorAdmin').value : '');
}

function actualizarEstadisticas(){
  // Los productos eliminados ya no cuentan como inventario activo
  const lista = obtenerProductos().filter(p => !productoEstaEliminado(p));
  const elCount = document.getElementById('statTotalProductos');
  const elValor = document.getElementById('statValorInventario');
  if (elCount) elCount.textContent = lista.length;
  if (elValor) elValor.textContent = formatoMoneda(lista.reduce((s, p) => s + p.precio, 0));
}

function cargarProductoEnFormulario(id){
  const p = obtenerProductos().find(x => x.id === id);
  if (!p) return;
  productoEditandoId = id;
  document.getElementById('inpCodigo').value = p.codigo;
  document.getElementById('inpNombre').value = p.nombre;
  document.getElementById('inpMarca').value = p.marca || '';
  document.getElementById('inpPrecio').value = p.precio;
  document.getElementById('inpCategoria').value = p.categoria || '';
  imagenSeleccionadaBase64 = null; // aún no se eligió una imagen nueva, se conserva la actual
  mostrarPreviewImagen(p.imagen);
  document.getElementById('tituloFormulario').textContent = 'Modificar producto';
  document.getElementById('btnGuardarProducto').textContent = 'Guardar cambios';
  document.getElementById('btnCancelarEdicion').classList.remove('section-hidden');
  document.getElementById('inpCodigo').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const CLAVE_BORRADOR = 'ts_borrador_producto';

// Guarda en sessionStorage lo que se lleva escrito en el formulario.
// sessionStorage sobrevive a un refresco de página (F5 / Live Server), a diferencia
// de las variables normales, que se pierden apenas se recarga el documento.
function guardarBorrador(){
  const borrador = {
    codigo: document.getElementById('inpCodigo').value,
    nombre: document.getElementById('inpNombre').value,
    marca: document.getElementById('inpMarca').value,
    precio: document.getElementById('inpPrecio').value,
    categoria: document.getElementById('inpCategoria').value,
    imagen: imagenSeleccionadaBase64 || null,
  };
  try {
    sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));
  } catch {
    // Si la imagen es muy pesada y no entra en el límite de sessionStorage,
    // guardamos igual el resto de los campos, sin la imagen.
    try {
      sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ ...borrador, imagen: null }));
    } catch { /* si ni así entra, simplemente no hay borrador esta vez */ }
  }
}

// Al cargar la página, si hay un borrador guardado (y no estamos editando un producto
// existente), lo restauramos en el formulario.
function restaurarBorrador(){
  const crudo = sessionStorage.getItem(CLAVE_BORRADOR);
  if (!crudo) return;
  try {
    const b = JSON.parse(crudo);
    if (b.codigo) document.getElementById('inpCodigo').value = b.codigo;
    if (b.nombre) document.getElementById('inpNombre').value = b.nombre;
    if (b.marca) document.getElementById('inpMarca').value = b.marca;
    if (b.precio) document.getElementById('inpPrecio').value = b.precio;
    if (b.categoria) document.getElementById('inpCategoria').value = b.categoria;
    if (b.imagen){
      imagenSeleccionadaBase64 = b.imagen;
      mostrarPreviewImagen(b.imagen);
    }
    if (b.codigo || b.nombre || b.marca || b.precio || b.categoria || b.imagen){
      mostrarToast('Se recuperó tu borrador anterior', 'ok');
    }
  } catch { /* borrador corrupto, se ignora */ }
}

function borrarBorrador(){
  sessionStorage.removeItem(CLAVE_BORRADOR);
}

function limpiarFormulario(){
  productoEditandoId = null;
  imagenSeleccionadaBase64 = null;
  document.getElementById('formProducto').reset();
  mostrarPreviewImagen(null);
  document.getElementById('tituloFormulario').textContent = 'Registrar producto';
  document.getElementById('btnGuardarProducto').textContent = 'Registrar producto';
  document.getElementById('btnCancelarEdicion').classList.add('section-hidden');
  ['errCodigo','errNombre','errMarca','errPrecio','errCategoria'].forEach(id => document.getElementById(id).textContent = '');
  borrarBorrador();
}

function confirmarEliminar(id){
  const p = obtenerProductos().find(x => x.id === id);
  if (!p) return;
  if (confirm(`¿Eliminar el producto "${p.nombre}" (${p.codigo})? Dejará de mostrarse en el catálogo, pero podrás restaurarlo luego desde esta misma tabla.`)){
    eliminarProducto(id);
    mostrarToast(`Producto "${p.codigo}" eliminado`, 'err');
    refrescarAdmin(document.getElementById('buscadorAdmin') ? document.getElementById('buscadorAdmin').value : '');
  }
}

/* Ordena una lista de productos por código (COD-001, COD-002, COD-013, COD-014...).
   Usamos { numeric: true } para que compare "013" y "014" como números y no como texto,
   así el orden es correcto aunque en el futuro haya códigos de más dígitos. */
function ordenarPorCodigo(lista){
  return [...lista].sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true, sensitivity: 'base' }));
}

function refrescarAdmin(termino = ''){
  const lista = termino ? buscarProductosEstatico(termino) : obtenerProductos();
  renderizarTablaAdmin(ordenarPorCodigo(lista));
  actualizarEstadisticas();
}

/* ---------------------------------------------------------
   7.1 RENDER — PÁGINA 3: ADMINISTRADOR (CUPONES)
--------------------------------------------------------- */
function renderizarTablaCupones(){
  const tbody = document.getElementById('tablaCuponesBody');
  if (!tbody) return;
  const lista = obtenerCupones();
  if (lista.length === 0){
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--ink-dim); padding:1.5rem;">No hay cupones registrados.</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(c => `
    <tr>
      <td><span class="chip">${escapeHtml(c.codigo)}</span></td>
      <td><span class="badge-ok">${Math.round(c.porcentaje * 100)}% de descuento</span></td>
      <td>${formatoMoneda(c.montoMinimo || 0)}</td>
      <td>
        <div class="row-actions">
          <button class="btn btn-danger btn-sm" data-eliminar-cupon="${escapeHtml(c.codigo)}">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-eliminar-cupon]').forEach(b =>
    b.addEventListener('click', () => confirmarEliminarCupon(b.dataset.eliminarCupon))
  );
}

function refrescarCupones(){
  renderizarTablaCupones();
}

function confirmarEliminarCupon(codigo){
  if (confirm(`¿Eliminar el cupón "${codigo}"? Si algún cliente lo tiene aplicado en su carrito ahora mismo, se le quitará automáticamente.`)){
    eliminarCupon(codigo);
    mostrarToast(`Cupón ${codigo} eliminado`, 'err');
    refrescarCupones();
  }
}

/* Validación de formulario del CRUD */
function validarFormularioProducto({ codigo, nombre, marca, precio, categoria }){
  let ok = true;
  const errCodigo = document.getElementById('errCodigo');
  const errNombre = document.getElementById('errNombre');
  const errMarca = document.getElementById('errMarca');
  const errPrecio = document.getElementById('errPrecio');
  const errCategoria = document.getElementById('errCategoria');
  errCodigo.textContent = ''; errNombre.textContent = ''; errMarca.textContent = ''; errPrecio.textContent = ''; errCategoria.textContent = '';

  if (!codigo.trim()){ errCodigo.textContent = 'El código es obligatorio.'; ok = false; }
  else if (existeDuplicado('codigo', codigo, productoEditandoId)){ errCodigo.textContent = 'Ya existe un producto con ese código exacto.'; ok = false; }

  if (!nombre.trim()){ errNombre.textContent = 'El nombre es obligatorio.'; ok = false; }
  else if (existeDuplicado('nombre', nombre, productoEditandoId)){ errNombre.textContent = 'Ya existe un producto con ese nombre exacto.'; ok = false; }

  if (!marca.trim()){ errMarca.textContent = 'La marca es obligatoria.'; ok = false; }

  if (!precio || Number(precio) <= 0){ errPrecio.textContent = 'Ingresa un precio válido mayor a 0.'; ok = false; }

  if (!categoria){ errCategoria.textContent = 'Selecciona una categoría.'; ok = false; }

  return ok;
}

/* ---------------------------------------------------------
   8. INICIALIZACIÓN POR PÁGINA
--------------------------------------------------------- */
/* ---------------------------------------------------------
   9. SINCRONIZACIÓN ENTRE PESTAÑAS (cliente en una pestaña,
      administrador en otra, mismo navegador)
--------------------------------------------------------- */
window.addEventListener('storage', (e) => {
  // Este evento SOLO se dispara en las pestañas que NO hicieron el cambio,
  // por eso es la forma correcta de enterarse de lo que hizo el admin en otra pestaña.

  if (e.key === DB_KEY){
    // Página 1: si el catálogo o el carrito están visibles, se repintan con datos frescos
    if (document.getElementById('gridProductos')){
      aplicarFiltrosCatalogo();
      renderizarCarrito();
      mostrarToast('El catálogo se actualizó con los últimos cambios', 'ok');
    }

    // Página 3: si el admin tiene la tabla abierta en otra pestaña, también se refresca
    if (document.getElementById('tablaAdminBody')){
      const buscadorAdmin = document.getElementById('buscadorAdmin');
      refrescarAdmin(buscadorAdmin ? buscadorAdmin.value : '');
    }
  }

  if (e.key === CUPONES_KEY){
    // Página 1: si el cliente tenía un cupón aplicado que el admin acaba de eliminar (o que
    // ya no llega al mínimo por un cambio de porcentaje/monto), renderizarCarrito lo detecta
    // solo (via sincronizarCuponConCarrito) y le avisa con un toast.
    if (document.getElementById('cartItems')) renderizarCarrito();
    if (document.getElementById('cuponesModalBody')) renderizarCuponesModal();

    // Página 3: si el admin tiene la lista de cupones abierta en otra pestaña
    if (document.getElementById('tablaCuponesBody')){
      refrescarCupones();
    }
  }
});

document.addEventListener('DOMContentLoaded', () => {
  inicializarProductos();
  inicializarCupones();
  actualizarContadorCarrito();

  /* ---- Página 1: productos.html / index.html ---- */
  if (document.getElementById('gridProductos')){
    aplicarFiltrosCatalogo();
    renderizarCarrito();

    const buscador = document.getElementById('buscadorProductos');
    if (buscador){
      buscador.addEventListener('input', () => {
        terminoBusquedaCatalogo = buscador.value.trim();
        aplicarFiltrosCatalogo();
      });
    }

    document.querySelectorAll('.tab-pill[data-categoria]').forEach(tab => {
      tab.addEventListener('click', () => {
        seleccionarCategoriaCatalogo(tab.dataset.categoria);
      });
    });

    // Enlaces de categoría del footer: si ya estamos en el catálogo, filtran
    // al instante y hacen scroll suave, sin recargar la página.
    document.querySelectorAll('.foot-cat-link[data-categoria]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        seleccionarCategoriaCatalogo(link.dataset.categoria);
        document.getElementById('gridProductos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    // Si llegamos desde otra página (login/admin) con "?categoria=xxx" en la URL,
    // se aplica ese filtro automáticamente y se hace scroll hasta el catálogo.
    const categoriaDesdeUrl = new URLSearchParams(window.location.search).get('categoria');
    if (categoriaDesdeUrl){
      seleccionarCategoriaCatalogo(categoriaDesdeUrl);
      setTimeout(() => {
        document.getElementById('gridProductos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }

    // Filtro estático por precio: solo se aplica al presionar el botón (no mientras se escribe)
    const btnAplicarFiltro = document.getElementById('btnAplicarFiltro');
    const btnLimpiarFiltro = document.getElementById('btnLimpiarFiltro');
    const inpPrecioMin = document.getElementById('filtroPrecioMin');
    const inpPrecioMax = document.getElementById('filtroPrecioMax');

    btnAplicarFiltro?.addEventListener('click', () => {
      const min = inpPrecioMin.value !== '' ? Number(inpPrecioMin.value) : null;
      const max = inpPrecioMax.value !== '' ? Number(inpPrecioMax.value) : null;
      if (min === null && max === null){
        mostrarToast('Ingresa al menos un precio (mínimo o máximo) para aplicar el filtro', 'err');
        return;
      }
      if (min !== null && max !== null && min > max){
        mostrarToast('El precio mínimo no puede ser mayor al máximo', 'err');
        return;
      }
      filtroPrecioMinActivo = min;
      filtroPrecioMaxActivo = max;
      aplicarFiltrosCatalogo();
      mostrarToast('Filtro de precio aplicado', 'ok');
    });

    btnLimpiarFiltro?.addEventListener('click', () => {
      inpPrecioMin.value = '';
      inpPrecioMax.value = '';
      filtroPrecioMinActivo = null;
      filtroPrecioMaxActivo = null;
      aplicarFiltrosCatalogo();
    });

    const btnCarrito = document.getElementById('btnAbrirCarrito');
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    const btnCerrarCarrito = document.getElementById('btnCerrarCarrito');
    const abrir = () => { renderizarCarrito(); drawer.classList.add('open'); overlay.classList.add('open'); document.body.classList.add('no-scroll'); };
    const cerrar = () => { drawer.classList.remove('open'); overlay.classList.remove('open'); document.body.classList.remove('no-scroll'); };
    btnCarrito?.addEventListener('click', abrir);
    btnCerrarCarrito?.addEventListener('click', cerrar);
    overlay?.addEventListener('click', cerrar);

    // Modal "Cupones disponibles" (botón en la barra superior)
    const btnCupones = document.getElementById('btnAbrirCupones');
    const cuponesModal = document.getElementById('cuponesModal');
    const cuponesOverlay = document.getElementById('cuponesOverlay');
    const btnCerrarCupones = document.getElementById('btnCerrarCupones');
    const abrirCupones = () => { renderizarCuponesModal(); cuponesModal.classList.add('open'); cuponesOverlay.classList.add('open'); document.body.classList.add('no-scroll'); };
    const cerrarCupones = () => { cuponesModal.classList.remove('open'); cuponesOverlay.classList.remove('open'); document.body.classList.remove('no-scroll'); };
    btnCupones?.addEventListener('click', abrirCupones);
    btnCerrarCupones?.addEventListener('click', cerrarCupones);
    cuponesOverlay?.addEventListener('click', cerrarCupones);

    // Modal "Acceso administrador" (código clave antes de entrar al login)
    const CODIGO_ADMIN = 'TSADMIN';
    const btnLoginAdmin = document.getElementById('btnLoginAdmin');
    const btnFooterLoginAdmin = document.getElementById('btnFooterLoginAdmin');
    const adminCodeModal = document.getElementById('adminCodeModal');
    const adminCodeOverlay = document.getElementById('adminCodeOverlay');
    const btnCerrarAdminCode = document.getElementById('btnCerrarAdminCode');
    const formAdminCode = document.getElementById('formAdminCode');
    const inpAdminCode = document.getElementById('inpAdminCode');
    const errAdminCode = document.getElementById('errAdminCode');
    const adminCodeRedirectBox = document.getElementById('adminCodeRedirectBox');
    const adminCodeHint = document.getElementById('adminCodeHint');

    const abrirAdminCode = () => {
      formAdminCode.reset();
      formAdminCode.style.display = '';
      formAdminCode.querySelectorAll('input, button').forEach(el => el.disabled = false);
      adminCodeRedirectBox.style.display = 'none';
      adminCodeHint.style.display = '';
      errAdminCode.textContent = '';
      adminCodeModal.classList.add('open');
      adminCodeOverlay.classList.add('open');
      document.body.classList.add('no-scroll');
      setTimeout(() => inpAdminCode?.focus(), 150);
    };
    const cerrarAdminCode = () => {
      adminCodeModal.classList.remove('open');
      adminCodeOverlay.classList.remove('open');
      document.body.classList.remove('no-scroll');
    };

    btnLoginAdmin?.addEventListener('click', abrirAdminCode);
    btnFooterLoginAdmin?.addEventListener('click', (e) => {
      // Si el modal de código clave existe en esta página (solo en index.html),
      // lo abrimos igual que el botón del header. Si no existe (login.html / admin.html),
      // dejamos que el enlace navegue directo a login.html.
      if (adminCodeModal){
        e.preventDefault();
        abrirAdminCode();
      }
    });
    btnCerrarAdminCode?.addEventListener('click', cerrarAdminCode);
    adminCodeOverlay?.addEventListener('click', cerrarAdminCode);

    formAdminCode?.addEventListener('submit', (e) => {
      e.preventDefault();
      const valor = inpAdminCode.value.trim().toUpperCase();
      if (valor === CODIGO_ADMIN){
        errAdminCode.textContent = '';
        formAdminCode.querySelectorAll('input, button').forEach(el => el.disabled = true);
        formAdminCode.style.display = 'none';
        adminCodeHint.style.display = 'none';
        adminCodeRedirectBox.style.display = 'flex';
        setTimeout(() => { window.location.href = 'login.html'; }, 1100);
      } else {
        errAdminCode.textContent = 'Código incorrecto. Verifica e intenta nuevamente.';
      }
    });

    document.getElementById('btnVaciarCarrito')?.addEventListener('click', () => {
      if (obtenerCarrito().length && confirm('¿Vaciar todo el carrito?')) vaciarCarrito();
    });

    document.getElementById('btnPagar')?.addEventListener('click', () => {
      const { carrito, total } = calcularTotales();
      if (!carrito.length){ mostrarToast('Tu carrito está vacío', 'err'); return; }
      quitarCupon();
      vaciarCarrito();
      mostrarToast(`Compra confirmada por ${formatoMoneda(total)}`, 'ok');
      cerrar();
    });

    // Cupón de descuento: el cliente escribe el código y lo aplica manualmente.
    // Cada cupón exige su propio monto mínimo de compra; si no se alcanza, se avisa.
    const inputCupon = document.getElementById('inputCupon');
    const btnAplicarCupon = document.getElementById('btnAplicarCupon');
    const intentarAplicarCupon = () => {
      const codigo = inputCupon.value.trim();
      if (!codigo){ mostrarToast('Escribe un código de cupón', 'err'); return; }

      const { subtotal } = calcularTotales();
      const resultado = aplicarCupon(codigo, subtotal);

      if (resultado.ok){
        inputCupon.value = '';
        renderizarCarrito();
        mostrarToast(`Cupón ${resultado.cupon.codigo} aplicado (${Math.round(resultado.cupon.porcentaje * 100)}% de descuento)`, 'ok');
      } else if (resultado.razon === 'monto_insuficiente'){
        mostrarToast(`El cupón ${resultado.cupon.codigo} requiere una compra mínima de ${formatoMoneda(resultado.cupon.montoMinimo)}. Te faltan ${formatoMoneda(resultado.faltante)}.`, 'err');
      } else {
        mostrarToast('Ese cupón no existe o ya no está disponible', 'err');
      }
    };
    btnAplicarCupon?.addEventListener('click', intentarAplicarCupon);
    inputCupon?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter'){ e.preventDefault(); intentarAplicarCupon(); }
    });
  }

  /* ---- Página 2: login.html ---- */
  // Nota: la verificación de "¿ya hay sesión activa?" ahora se hace en el <head>
  // de login.html, antes de que se pinte la página (evita el parpadeo del formulario).
  const formLogin = document.getElementById('formLogin');
  if (formLogin){
    formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      const usuario = document.getElementById('inpUsuario').value.trim();
      const password = document.getElementById('inpPassword').value;
      const alerta = document.getElementById('alertaAcceso');

      if (iniciarSesion(usuario, password)){
        alerta.classList.remove('show');
        formLogin.querySelectorAll('input, button').forEach(el => el.disabled = true);
        const redirectBox = document.getElementById('redirectBox');
        if (redirectBox){
          formLogin.style.display = 'none';
          redirectBox.style.display = 'flex';
        }
        setTimeout(() => { window.location.href = 'admin.html'; }, 1200);
      } else {
        alerta.classList.add('show');
        alerta.querySelector('.msg-alerta').textContent = 'Alerta: Acceso Denegado. Usuario o contraseña incorrectos.';
        document.getElementById('inpPassword').value = '';
        formLogin.classList.add('shake');
        setTimeout(() => formLogin.classList.remove('shake'), 400);
      }
    });
  }

  /* ---- Página 3: admin.html ---- */
  if (document.getElementById('tablaAdminBody')){
    requerirSesion();
    refrescarAdmin();
    refrescarCupones();
    restaurarBorrador();

    document.getElementById('logoutBtn')?.addEventListener('click', cerrarSesion);

    // Si el usuario está creando o editando un producto (formulario con datos, o en
    // modo "modificar producto") y hace clic en el logo "TechStock" para ir al inicio,
    // le pedimos confirmación antes de sacarlo de la página y perder lo que no guardó.
    const hayCambiosSinGuardarEnProducto = () => {
      if (productoEditandoId) return true;
      return ['inpCodigo','inpNombre','inpMarca','inpPrecio','inpCategoria'].some(id => {
        const el = document.getElementById(id);
        return !!(el && el.value && el.value.trim() !== '');
      });
    };
    const confirmarSalidaAlCatalogo = (e) => {
      if (hayCambiosSinGuardarEnProducto()){
        const confirmado = confirm('Tienes datos sin guardar en el formulario de producto. ¿Seguro que deseas salir al catálogo? Se perderán los cambios no guardados.');
        if (!confirmado) e.preventDefault();
      }
    };
    document.getElementById('brandLinkAdmin')?.addEventListener('click', confirmarSalidaAlCatalogo);
    document.getElementById('verCatalogoLink')?.addEventListener('click', confirmarSalidaAlCatalogo);
    document.getElementById('inicioFooterLink')?.addEventListener('click', confirmarSalidaAlCatalogo);

    // Formulario de cupones: registrar un nuevo cupón (código + porcentaje LIBRE + monto mínimo)
    const formCupon = document.getElementById('formCupon');
    formCupon?.addEventListener('submit', (e) => {
      e.preventDefault();
      const codigo = document.getElementById('inpCuponCodigo').value.trim().toUpperCase();
      const porcentajeInput = document.getElementById('inpCuponPorcentaje').value;
      const montoInput = document.getElementById('inpCuponMonto').value;
      const errCodigo = document.getElementById('errCuponCodigo');
      const errPorcentaje = document.getElementById('errCuponPorcentaje');
      const errMonto = document.getElementById('errCuponMonto');
      errCodigo.textContent = '';
      errPorcentaje.textContent = '';
      errMonto.textContent = '';

      let ok = true;
      if (!codigo){ errCodigo.textContent = 'El código es obligatorio.'; ok = false; }
      else if (existeCupon(codigo)){ errCodigo.textContent = 'Ya existe un cupón con ese código exacto.'; ok = false; }

      if (!porcentajeInput || Number(porcentajeInput) <= 0 || Number(porcentajeInput) > 100){
        errPorcentaje.textContent = 'Ingresa un porcentaje válido entre 1 y 100.'; ok = false;
      }

      if (montoInput !== '' && Number(montoInput) < 0){
        errMonto.textContent = 'El monto mínimo no puede ser negativo.'; ok = false;
      }

      if (!ok) return;

      registrarCupon({
        codigo,
        porcentaje: Number(porcentajeInput) / 100,
        montoMinimo: montoInput !== '' ? Number(montoInput) : 0,
      });
      mostrarToast(`Cupón ${codigo} registrado correctamente`, 'ok');
      formCupon.reset();
      refrescarCupones();
    });

    const buscadorAdmin = document.getElementById('buscadorAdmin');
    buscadorAdmin?.addEventListener('input', () => refrescarAdmin(buscadorAdmin.value));

    // Al elegir un archivo de imagen, lo convertimos a base64 y mostramos la vista previa
    const inpImagen = document.getElementById('inpImagen');
    inpImagen?.addEventListener('change', async () => {
      const archivo = inpImagen.files[0];
      if (!archivo) return;
      try {
        imagenSeleccionadaBase64 = await leerImagenComoBase64(archivo);
        mostrarPreviewImagen(imagenSeleccionadaBase64);
        guardarBorrador();
      } catch {
        mostrarToast('No se pudo leer la imagen', 'err');
      }
    });

    const formProducto = document.getElementById('formProducto');
    ['inpCodigo','inpNombre','inpMarca','inpPrecio','inpCategoria'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', guardarBorrador);
    });
    formProducto?.addEventListener('submit', (e) => {
      e.preventDefault();
      const datos = {
        codigo: document.getElementById('inpCodigo').value.trim(),
        nombre: document.getElementById('inpNombre').value.trim(),
        marca: document.getElementById('inpMarca').value.trim(),
        precio: document.getElementById('inpPrecio').value,
        categoria: document.getElementById('inpCategoria').value,
      };
      if (!validarFormularioProducto(datos)) return;

      if (productoEditandoId){
        // Si no se eligió una imagen nueva, "datos" no lleva "imagen" y se conserva la actual
        if (imagenSeleccionadaBase64) datos.imagen = imagenSeleccionadaBase64;
        modificarProducto(productoEditandoId, datos);
        mostrarToast('Producto actualizado correctamente', 'ok');
      } else {
        const imagen = imagenSeleccionadaBase64 || generarImagen(datos.nombre, '#5B8CFF');
        registrarProducto({ ...datos, imagen });
        mostrarToast('Producto registrado correctamente', 'ok');
      }
      limpiarFormulario();
      refrescarAdmin(buscadorAdmin ? buscadorAdmin.value : '');
    });

    document.getElementById('btnCancelarEdicion')?.addEventListener('click', limpiarFormulario);

    document.getElementById('btnLimpiarCampos')?.addEventListener('click', limpiarFormulario);
  }
});