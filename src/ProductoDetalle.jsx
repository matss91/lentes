
import { useState } from "react";
import "./detalle.css";

function ProductoDetalle({
  producto,
  onVolver,
  onAgregar,
}) {
  const [fotoSeleccionada, setFotoSeleccionada] = useState(0);

  function agregarProducto() {
    if (
      producto.estado === "vendido" ||
      producto.estado === "reservado"
    ) {
      return;
    }

    onAgregar(producto);
  }

  function obtenerUrlImagen(imagen) {
    if (!imagen) return "";

    if (imagen.includes("/api/imagen?url=")) {
      return imagen;
    }

    if (imagen.includes(".blob.vercel-storage.com")) {
      return `https://espacioarte.vercel.app/api/imagen?url=${encodeURIComponent(
        imagen
      )}`;
    }

    return imagen;
  }

  const tieneOferta =
    producto.oferta === true &&
    Number(producto.precioOferta) > 0 &&
    Number(producto.precioOferta) < Number(producto.precio);

  const precioActual = tieneOferta
    ? producto.precioOferta
    : producto.precio;

  const porcentajeDescuento = tieneOferta
    ? Math.round(
        ((Number(producto.precio) -
          Number(producto.precioOferta)) /
          Number(producto.precio)) *
          100
      )
    : 0;

  return (
    <section className="productoDetalle">

      <button
        type="button"
        className="volver"
        onClick={onVolver}
      >
        ← Volver a productos
      </button>

      <div className="detalleContenido">

        {/* GALERÍA DE IMÁGENES */}

        <div className="detalleImagen">

          <div className="imagenPrincipal">
            <img
              src={obtenerUrlImagen(
                producto.imagenes?.[fotoSeleccionada]
              )}
              alt={producto.nombre}
            />
          </div>

          {producto.imagenes?.length > 1 && (
            <div className="miniaturas">

              {producto.imagenes.map((imagen, index) => (
                <button
                  type="button"
                  key={`${imagen}-${index}`}
                  className={
                    fotoSeleccionada === index
                      ? "miniatura activa"
                      : "miniatura"
                  }
                  onClick={() => setFotoSeleccionada(index)}
                  aria-label={`Ver imagen ${index + 1}`}
                >
                  <img
                    src={obtenerUrlImagen(imagen)}
                    alt={`${producto.nombre} ${index + 1}`}
                  />
                </button>
              ))}

            </div>
          )}

        </div>

        {/* INFORMACIÓN DEL PRODUCTO */}

        <div className="detalleInfo">

          {/* TÍTULO */}

          <div className="detalleTitulo">

            <h1 className="detalleNombre">
              {producto.nombre}
            </h1>

            {producto.destacado === true && (
              <span className="etiquetaDestacado">
                DESTACADO
              </span>
            )}

          </div>

          {/* PRECIOS */}

          <div className="detallePrecios">

            {tieneOferta && (
              <p className="precioOriginal">
                ${Number(producto.precio).toLocaleString("es-AR")}
              </p>
            )}

            <p className={tieneOferta ? "precioOferta" : "detallePrecio"}>
              ${Number(precioActual).toLocaleString("es-AR")}
            </p>

            {tieneOferta && (
              <span className="detalleDescuento">
                {porcentajeDescuento}% OFF
              </span>
            )}

          </div>

          {/* DESCRIPCIÓN BREVE */}

          {producto.descripcion && (
            <p className="detalleDescripcion">
              {producto.descripcion}
            </p>
          )}

          {/* BOTÓN CARRITO */}

          <button
            type="button"
            className="boton-accion detalleButton"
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

          {/* BOTÓN WHATSAPP */}

          <a
            className="boton-accion boton-whatsapp"
            href={`https://wa.me/5491160185360?text=${encodeURIComponent(
              `Hola! Estoy interesado/a en la obra "${producto.nombre}" con un precio de $${Number(
                precioActual
              ).toLocaleString("es-AR")}. Quisiera consultar sobre su disponibilidad y compra.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar por WhatsApp
          </a>

          {/* DESCRIPCIÓN AMPLIADA - AL FINAL */}

          {producto.descripcionLarga?.trim() && (
            <div className="detalleDescripcionLarga">

              <h3>Sobre esta obra</h3>

              <p>{producto.descripcionLarga}</p>

            </div>
          )}

          {/* CARACTERÍSTICAS - AL FINAL */}

          {producto.caracteristicas?.length > 0 && (
            <div className="detalleCaracteristicas">

              <h3>Características de la obra</h3>

              <div className="listaCaracteristicas">

                {producto.caracteristicas.map((item, index) => (
                  <div
                    className="itemCaracteristica"
                    key={index}
                  >
                    <span>{item.nombre}</span>
                    <strong>{item.valor}</strong>
                  </div>
                ))}

              </div>

            </div>
          )}

        </div>

      </div>

    </section>
  );
}

export default ProductoDetalle;
