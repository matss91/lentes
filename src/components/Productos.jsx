
import "./productos.css";
import { useRef } from "react";
function Productos({
  productos,
  categorias,
  categoriaFiltro = null,
  onVerDetalle,
  onAgregar,
  onVerCategoria,
}) {
  const destacadosRef = useRef(null);
const ofertasRef = useRef(null);

const desplazarCarrusel = (ref, direccion) => {
  if (!ref.current) return;

  const carrusel = ref.current;
  const producto = carrusel.querySelector(".producto");

  if (!producto) return;

  const estilos = window.getComputedStyle(carrusel);
  const gap = parseFloat(estilos.columnGap) || 0;

  const anchoProducto = producto.getBoundingClientRect().width;

  carrusel.scrollBy({
    left: direccion * (anchoProducto + gap),
    behavior: "smooth",
  });
};
  // Validar oferta
  const tieneOferta = (producto) =>
    producto.oferta === true &&
    Number(producto.precioOferta) > 0 &&
    Number(producto.precioOferta) < Number(producto.precio);

  // Productos destacados disponibles
  const productosDestacados = productos.filter(
    (producto) =>
      producto.destacado === true &&
      producto.estado === "disponible"
  );

  // Productos en oferta disponibles
  const productosEnOferta = productos.filter(
    (producto) =>
      producto.estado === "disponible" &&
      tieneOferta(producto)
  );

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
                : "VENDIDA"}
          </p>

          {ofertaValida ? (
            <div className="preciosProducto">
              <p className="precioOriginal">
                ${Number(producto.precio).toLocaleString("es-AR")}
              </p>

              <p className="precioOferta">
                ${Number(producto.precioOferta).toLocaleString("es-AR")}
              </p>

              <span className="descuentoProducto">
                {descuento}% OFF
              </span>
            </div>
          ) : (
            <p className="precio">
              ${Number(producto.precio).toLocaleString("es-AR")}
            </p>
          )}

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
              : "Ver detalle"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <main id="productos">
      <h2>
        {categoriaFiltro || "Nuestras obras"}
      </h2>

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

