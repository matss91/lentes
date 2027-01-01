
import { useState } from "react";
import "./detalle.css";

function ProductoDetalle({ producto, onVolver, onAgregar }) {
  const [fotoSeleccionada, setFotoSeleccionada] = useState(0);
  const stockDisponible = Math.max(
    0,
    Number(
      producto.stockDisponible ??
      (
        Number(producto.stock ?? 0) -
        Number(producto.stockReservado ?? 0) -
        Number(producto.stockVendido ?? 0)
      )
    )
  );
  // =========================================
  // IMÁGENES
  // =========================================

  const obtenerUrlImagen = (url) => {
    if (!url) return "";

    if (url.includes("/api/imagen?url=")) {
      return url;
    }

    if (url.includes(".blob.vercel-storage.com")) {
      return `https://espacioarte.vercel.app/api/imagen?url=${encodeURIComponent(url)}`;
    }

    return url;
  };

  const imagenes = producto.imagenes?.length
    ? producto.imagenes
    : producto.imagen
      ? [producto.imagen]
      : [];

  const imagenPrincipal = imagenes[fotoSeleccionada];

  // =========================================
  // OFERTAS Y PRECIOS
  // =========================================

  const tieneOferta =
    producto.oferta === true &&
    Number(producto.precioOferta) > 0 &&
    Number(producto.precioOferta) < Number(producto.precio);

  const precioActual = tieneOferta
    ? Number(producto.precioOferta)
    : Number(producto.precio);

  const porcentajeDescuento = tieneOferta
    ? Math.round(
        ((Number(producto.precio) - precioActual) /
          Number(producto.precio)) * 100
      )
    : 0;

  const formatearPrecio = (precio) =>
    Number(precio).toLocaleString("es-AR");

  // =========================================
  // CARRITO
  // =========================================

  const agregarProducto = () => {
  if (
    producto.estado === "vendido" ||
    producto.estado === "reservado" ||
    stockDisponible <= 0
  ) {
    return;
  }

  onAgregar(producto);
};

  // =========================================
  // WHATSAPP
  // =========================================

  const mensajeWhatsApp = encodeURIComponent(
    `Hola! Estoy interesado/a en la obra "${producto.nombre}". ¿Me podrían dar más información?`
  );

  const linkWhatsApp = `https://wa.me/5491160185360?text=${mensajeWhatsApp}`;

  // =========================================
  // COMPONENTE
  // =========================================

  return (
    <section className="productoDetalle">

      {/* VOLVER */}

      <button className="botonVolver" onClick={onVolver}>
        ← Volver a los productos
      </button>

      {/* CONTENIDO SUPERIOR */}

      <div className="detalleContenido">

        {/* INFORMACIÓN */}

        <div className="detalleInfo">

          {/* NOMBRE */}

          <div className="detalleTitulo">

            <h1>{producto.nombre}</h1>

            {producto.destacado && (
              <span className="etiquetaDestacado">
                DESTACADO
              </span>
            )}

          </div>

          {/* PRECIOS */}

     <div className="detallePrecios">

  {tieneOferta && (
    <span className="detallePrecioAnterior">
      ${formatearPrecio(producto.precio)}
    </span>
  )}

  <span className="detallePrecioActual">
    ${formatearPrecio(precioActual)}
  </span>

  {tieneOferta && (
    <span className="detalleDescuento">
      -{porcentajeDescuento}%
    </span>
  )}

</div>
{/* STOCK DISPONIBLE */}
<div className="detalleStock">

  {producto.estado === "vendido" ? (
    <span className="stockAgotado">
      Obra vendida
    </span>
  ) : producto.estado === "reservado" ? (
    <span className="stockReservado">
      Obra reservada
    </span>
  ) : stockDisponible === 0 ? (
    <span className="stockAgotado">
      Sin stock disponible
    </span>
  ) : stockDisponible <= 2 ? (
    <span className="stockReservado">
      Últimas unidades: {stockDisponible}
    </span>
  ) : (
    <span className="stockDisponible">
      Disponibles: {stockDisponible} unidades
    </span>
  )}

</div>
          {/* DESCRIPCIÓN CORTA */}

          {producto.descripcion && (
            <p className="detalleDescripcion">
              {producto.descripcion}
            </p>
          )}

          {/* BOTONES */}

          <div className="detalleAcciones">

           <button
  className="botonAgregarCarrito"
  onClick={agregarProducto}
  disabled={
    producto.estado === "vendido" ||
    producto.estado === "reservado" ||
    stockDisponible <= 0
  }
>
  {producto.estado === "vendido"
    ? "Obra vendida"
    : producto.estado === "reservado"
      ? "Obra reservada"
      : stockDisponible <= 0
        ? "Sin stock disponible"
        : "Agregar al carrito"}
</button>
            <a
              className="botonWhatsApp"
              href={linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
            >
              Consultar por WhatsApp
            </a>

          </div>

        </div>

        {/* GALERÍA */}

        <div className="detalleImagen">

          {imagenPrincipal && (
            <div className="imagenPrincipal">
              <img
                src={obtenerUrlImagen(imagenPrincipal)}
                alt={producto.nombre}
              />
            </div>
          )}

          {/* MINIATURAS */}

          {imagenes.length > 1 && (
            <div className="miniaturas">

              {imagenes.map((imagen, index) => (
                <button
                  type="button"
                  key={index}
                  className={`miniatura ${
                    fotoSeleccionada === index ? "activa" : ""
                  }`}
                  onClick={() => setFotoSeleccionada(index)}
                  aria-label={`Ver imagen ${index + 1}`}
                >
                  <img
                    src={obtenerUrlImagen(imagen)}
                    alt={`${producto.nombre} - imagen ${index + 1}`}
                  />
                </button>
              ))}

            </div>
          )}

        </div>

      </div>

      {/* DESCRIPCIÓN AMPLIADA */}

      {producto.descripcionLarga?.trim() && (
        <div className="detalleDescripcionLarga">

          <h3>Sobre esta obra</h3>

          <p>{producto.descripcionLarga}</p>

        </div>
      )}

      {/* CARACTERÍSTICAS */}

      {producto.caracteristicas?.length > 0 && (
        <div className="detalleCaracteristicas">

          <h3>Características de la obra</h3>

          <div className="listaCaracteristicas">

            {producto.caracteristicas.map((item, index) => (
              <div className="itemCaracteristica" key={index}>

                <span className="caracteristicaNombre">
                  {item.nombre}
                </span>

                <strong className="caracteristicaValor">
                  {item.valor}
                </strong>

              </div>
            ))}

          </div>

        </div>
      )}

    </section>
  );
}

export default ProductoDetalle;
