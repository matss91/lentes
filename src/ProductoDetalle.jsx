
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
    if (!imagen) {
      return "";
    }

    // Si ya pasa por nuestra API
    if (imagen.includes("/api/imagen?url=")) {
      return imagen;
    }

    // Si la imagen está guardada en Vercel Blob privado
    if (imagen.includes(".blob.vercel-storage.com")) {
      return `https://espacioarte.vercel.app/api/imagen?url=${encodeURIComponent(
        imagen
      )}`;
    }

    // Imágenes locales o URLs públicas
    return imagen;
  }
console.log("Producto:", producto.nombre);
console.log("Destacado:", producto.destacado);
console.log("Oferta:", producto.oferta);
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

        <div className="detalleImagen">

          {/* FOTO PRINCIPAL */}
          <img
            src={obtenerUrlImagen(
              producto.imagenes?.[fotoSeleccionada]
            )}
            alt={producto.nombre}
          />

          {/* MINIATURAS */}
          <div className="miniaturas">
            {producto.imagenes?.map((imagen, index) => (
              <button
                type="button"
                key={`${imagen}-${index}`}
                className={
                  fotoSeleccionada === index
                    ? "miniatura activa"
                    : "miniatura"
                }
                onClick={() => setFotoSeleccionada(index)}
              >
                <img
                  src={obtenerUrlImagen(imagen)}
                  alt={`${producto.nombre} ${index + 1}`}
                />
              </button>
            ))}
          </div>

        </div>

        <div className="detalleInfo">
<div className="etiquetasProducto">
  {producto.destacado === true && (
    <span className="etiquetaDestacado">
      DESTACADO
    </span>
  )}
</div>
          <h1 className="detalleNombre">
            {producto.nombre}
          </h1>

          <div className="detallePrecios">

  {producto.oferta &&
Number(producto.precioOferta) > 0 &&
Number(producto.precioOferta) < Number(producto.precio) ? (
    <>
      <p className="precioOriginal">
        ${Number(producto.precio).toLocaleString("es-AR")}
      </p>

      <p className="precioOferta">
        ${Number(producto.precioOferta).toLocaleString("es-AR")}
      </p>
    </>
  ) : (
    <p className="detallePrecio">
      ${Number(producto.precio).toLocaleString("es-AR")}
    </p>
  )}

</div>
{producto.oferta &&
  Number(producto.precioOferta) > 0 &&
  Number(producto.precioOferta) < Number(producto.precio) && (
    <span className="detalleDescuento">
      {Math.round(
        ((Number(producto.precio) -
          Number(producto.precioOferta)) /
          Number(producto.precio)) *
          100
      )}% OFF
    </span>
)}
          <p className="detalleDescripcion">
            {producto.descripcion}
          </p>

          {/* BOTÓN AGREGAR AL CARRITO */}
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
              `Hola! Estoy interesado/a en la obra "${producto.nombre}" 
con un precio de $${Number(
  producto.oferta && producto.precioOferta
    ? producto.precioOferta
    : producto.precio
).toLocaleString("es-AR")}.
Quisiera consultar sobre su disponibilidad y compra.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar por WhatsApp
          </a>

         

        </div>
             {/* DESCRIPCIÓN LARGA */}
        {producto.descripcionLarga?.trim() && (
          <div className="detalleDescripcionLarga">
            <h3>Sobre esta obra</h3>
            <p>{producto.descripcionLarga}</p>
          </div>
        )}
 {/* CARACTERÍSTICAS DE LA OBRA */}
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

    </section>
  );
}

export default ProductoDetalle;
