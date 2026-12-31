
import "./productos.css";
import { useRef, useEffect } from "react";
function Productos({
  productos,
  categorias,
  categoriaFiltro = null,
  onVerDetalle,
  onAgregar,
  onVerCategoria,
  onVolverAlInicio,
}) {
const destacadosRef = useRef(null);
const ofertasRef = useRef(null);

const desplazarCarrusel = (ref, direccion) => {
  const carrusel = ref.current;
  if (!carrusel) return;

  const tarjeta = carrusel.querySelector(".producto");
  if (!tarjeta) return;

  const gap = parseFloat(
    window.getComputedStyle(carrusel).gap
  ) || 0;

  const paso = tarjeta.getBoundingClientRect().width + gap;
  const maximo = carrusel.scrollWidth - carrusel.clientWidth;

  if (direccion > 0 && carrusel.scrollLeft >= maximo - 3) {
    carrusel.scrollTo({ left: 0, behavior: "smooth" });
  } else if (direccion < 0 && carrusel.scrollLeft <= 3) {
    carrusel.scrollTo({ left: maximo, behavior: "smooth" });
  } else {
    carrusel.scrollBy({
      left: direccion * paso,
      behavior: "smooth",
    });
  }
};
  // Validar oferta
  const tieneOferta = (producto) =>
    producto.oferta === true &&
    Number(producto.precioOferta) > 0 &&
    Number(producto.precioOferta) < Number(producto.precio);

const productosDestacados = productos.filter(
  (producto) =>
    producto.destacado === true &&
    producto.estado === "disponible" &&
    Number.isSafeInteger(producto.stockDisponible) &&
    producto.stockDisponible > 0
);

const productosEnOferta = productos.filter(
  (producto) =>
    producto.estado === "disponible" &&
    Number.isSafeInteger(producto.stockDisponible) &&
    producto.stockDisponible > 0 &&
    tieneOferta(producto)
);
// DESPLAZAMIENTO AUTOMÁTICO DESTACADOS
useEffect(() => {
  if (productosDestacados.length <= 1) return;

  const intervalo = setInterval(() => {
    desplazarCarrusel(destacadosRef, 1);
  }, 4000);

  return () => clearInterval(intervalo);
}, [productosDestacados.length]);

// DESPLAZAMIENTO AUTOMÁTICO OFERTAS
useEffect(() => {
  if (productosEnOferta.length <= 1) return;

  const intervalo = setInterval(() => {
    desplazarCarrusel(ofertasRef, 1);
  }, 4000);

  return () => clearInterval(intervalo);
}, [productosEnOferta.length]);
  // Categorías visibles
  const categoriasVisibles = categoriaFiltro
    ? categorias.filter(
        (categoria) => categoria === categoriaFiltro
      )
    : categorias;

  // Agrupar productos por categoría
  const productosPorCategoria = categoriasVisibles
    .map((categoria) => {
      const productosCategoria = productos.filter(
        (producto) =>
          producto.categoria?.trim() === categoria
      );

return {
  categoria: categoria,
  productos: productosCategoria,
};
    })
    .filter((grupo) => grupo.productos.length > 0);
// Generar tarjetas de categorías
const renderizarCategoria = (grupo) => {
  const producto = grupo.productos[0];
  const imagen = producto.imagenes?.[0];

  const urlImagen =
    imagen?.startsWith("https://") &&
    imagen.includes(".private.blob.vercel-storage.com")
      ? `${import.meta.env.VITE_API_URL}/api/imagen?url=${encodeURIComponent(imagen)}`
      : imagen;

  return (
    <div className="producto tarjetaCategoria" key={grupo.categoria}>
      <img
        className="imagenObra"
        src={urlImagen}
        alt={grupo.categoria}
      />

      <div className="productoInfo">
        <h3>{grupo.categoria}</h3>

        <button
          type="button"
          onClick={() => onVerCategoria(grupo.categoria)}
        >
          Ir a categoría
        </button>
      </div>
    </div>
  );
};
  // Generar tarjetas de productos
  const renderizarProducto = (
    producto,
    esCategoriaInicio = false,
    categoria = null
  ) => {
    const ofertaValida = tieneOferta(producto);

    const descuento = ofertaValida
      ? Math.round(
          ((Number(producto.precio) -
            Number(producto.precioOferta)) /
            Number(producto.precio)) *
            100
        )
      : 0;

    const imagen = producto.imagenes?.[0];

    const urlImagen =
      imagen?.startsWith("https://") &&
      imagen.includes(".private.blob.vercel-storage.com")
        ? `${import.meta.env.VITE_API_URL}/api/imagen?url=${encodeURIComponent(
            imagen
          )}`
        : imagen;

    return (
      <div
        className={`producto ${
          producto.estado === "disponible"
            ? "productoDisponible"
            : "productoVendido"
        }`}
        key={producto.id}
      >
        <div className="etiquetasProducto">
          {producto.destacado === true && (
            <span className="etiquetaDestacado">
              DESTACADO
            </span>
          )}

          {ofertaValida && (
            <span className="etiquetaOferta">
              OFERTA
            </span>
          )}
        </div>

        <img
          className="imagenObra"
          onClick={() => onVerDetalle(producto)}
          style={{ cursor: "pointer" }}
          src={urlImagen}
          alt={producto.nombre}
        />

        <div className="productoInfo">
          <h3
            onClick={() => onVerDetalle(producto)}
            style={{ cursor: "pointer" }}
          >
            {producto.nombre}
          </h3>

          <p
            className={
              producto.estado === "disponible"
                ? "estadoDisponible"
                : "estadoVendido"
            }
          >
            {producto.estado === "disponible"
              ? "DISPONIBLE"
              : producto.estado === "reservado"
                ? "RESERVADA"
                : "No disponible"}
          </p>

        
<div className="preciosProducto">
  {ofertaValida ? (
    <>
      <p className="precioOriginal">
        ${Number(producto.precio).toLocaleString("es-AR")}
      </p>

      <p className="precioOferta">
        ${Number(producto.precioOferta).toLocaleString("es-AR")}
      </p>

      <span className="descuentoProducto">
        {descuento}% OFF
      </span>
    </>
  ) : (
    <p className="precio">
      ${Number(producto.precio).toLocaleString("es-AR")}
    </p>
  )}
</div>
<div className="stockProducto">
  {Number.isSafeInteger(producto.stockDisponible)
    ? producto.stockDisponible > 0
      ? `${producto.stockDisponible} disponibles`
      : "Sin stock"
    : "Stock no disponible"}
</div>

          <button
            type="button"
            onClick={() =>
              esCategoriaInicio
                ? onVerCategoria(categoria)
                : onVerDetalle(producto)
            }
          >
            {esCategoriaInicio
              ? "Ir a categoría"
              : "consultar o reservar"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <main id="productos">
     {!categoriaFiltro && (
  <h2>Nuestras obras</h2>
)}

{categoriaFiltro && (
  <button
    type="button"
    className="botonVolverInicio"
    onClick={onVolverAlInicio}
  >
    ← Volver a la página principal
  </button>
)}

      {/* OBRAS DESTACADAS */}
    
    {/* OBRAS DESTACADAS */}
{!categoriaFiltro &&
  productosDestacados.length > 0 && (
    <section className="seccionDestacados">
      <h2 className="tituloCategoria">Destacados</h2>

      <div className="contenedorCarrusel">
        <button
          className="flechaCarrusel"
          onClick={() => desplazarCarrusel(destacadosRef, -1)}
          aria-label="Productos anteriores"
        >
          ‹
        </button>

       <div className="carruselProductos" ref={destacadosRef}>
  {productosDestacados.map((producto) =>
    renderizarProducto(producto)
  )}
</div>

        <button
          className="flechaCarrusel"
          onClick={() => desplazarCarrusel(destacadosRef, 1)}
          aria-label="Productos siguientes"
        >
          ›
        </button>
      </div>
    </section>
)}

      {/* OFERTAS */}
      {/* OFERTAS */}
{!categoriaFiltro &&
  productosEnOferta.length > 0 && (
    <section className="seccionOfertas">
      <h2 className="tituloCategoria">Ofertas</h2>

      <div className="contenedorCarrusel">
        <button
          className="flechaCarrusel"
          onClick={() => desplazarCarrusel(ofertasRef, -1)}
          aria-label="Ofertas anteriores"
        >
          ‹
        </button>

        <div className="carruselProductos" ref={ofertasRef}>
          {productosEnOferta.map((producto) =>
            renderizarProducto(producto)
          )}
        </div>

        <button
          className="flechaCarrusel"
          onClick={() => desplazarCarrusel(ofertasRef, 1)}
          aria-label="Ofertas siguientes"
        >
          ›
        </button>
      </div>
    </section>
)}

    {/* CATEGORÍAS */}

{!categoriaFiltro ? (
  <section className="seccionCategoria">
    <h2 className="tituloCategoria">Categorías</h2>

    <div className="productos">
      {productosPorCategoria.map((grupo) =>
        renderizarCategoria(grupo)
      )}
    </div>
  </section>
) : (
  productosPorCategoria.map((grupo) => (
    <section
      key={grupo.categoria}
      id={`categoria-${grupo.categoria
        .toLowerCase()
        .replace(/\s+/g, "-")}`}
      className="seccionCategoria"
    >
      <h2 className="tituloCategoria">
        {grupo.categoria}
      </h2>

      <div className="productos">
        {grupo.productos.map((producto) =>
          renderizarProducto(producto)
        )}
      </div>
    </section>
  ))
)}
    </main>
  );
}

export default Productos;

