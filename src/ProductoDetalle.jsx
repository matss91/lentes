

import { useState } from "react";
import "./detalle.css";

function ProductoDetalle({ producto, onVolver, onAgregar }) {
  const [fotoSeleccionada, setFotoSeleccionada] = useState(0);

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
          Number(producto.precio)) *
          100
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
      producto.estado === "reservado"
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

      {/* =====================================
          CONTENIDO SUPERIOR
          ESCRITORIO: DOS COLUMNAS
          MOBILE: INFORMACIÓN PRIMERO
      ===================================== */}

      <div className="detalleContenido">

        {/* INFORMACIÓN DEL PRODUCTO */}

        <div className="detalleInfo">

          {/* NOMBRE Y DESTACADO */}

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
                {porcentajeDescuento}% OFF
              </span>
            )}

          </div>

          {/* DESCRIPCIÓN CORTA */}

          {producto.descripcion && (
            <p className="detalleDescripcion">
              {producto.descripcion}
            </p>
          )}

          {/* AGREGAR AL CARRITO */}

          <button
            className="botonAgregarCarrito"
            onClick={agregarProducto}
            disabled={
              producto.estado === "vendido" ||
              producto.estado === "reservado"
            }
          >
            {producto.estado === "vendido"
              ? "Obra vendida"
              : producto.estado === "reservado"
                ? "Obra reservada"
                : "Agregar al carrito"}
          </button>

          {/* WHATSAPP */}

          <a
            className="botonWhatsApp"
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar por WhatsApp
          </a>

        </div>

        {/* GALERÍA DE IMÁGENES */}

        <div className="detalleImagen">

          {imagenPrincipal && (
            <div className="imagenPrincipal">
              <img
                src={obtenerUrlImagen(imagenPrincipal)}
                alt={producto.nombre}
              />
            </div>
          )}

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

      {/* =====================================
          DESCRIPCIÓN AMPLIADA
          FUERA DE detalleContenido
          OCUPA EL 100%
      ===================================== */}

      {producto.descripcionLarga?.trim() && (
        <div className="detalleDescripcionLarga">

          <h3>Sobre esta obra</h3>

          <p>{producto.descripcionLarga}</p>

        </div>
      )}

      {/* =====================================
          CARACTERÍSTICAS
          FUERA DE detalleContenido
          OCUPA EL 100%
      ===================================== */}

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
