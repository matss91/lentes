import "./productos.css";
function Productos({
  productos,
  onVerDetalle,
  onAgregar,
}) {
  return (
    <main id="productos">

      <h2>
        Nuestras obras
      </h2>

      <div className="productos">

        {productos.map((producto) => (
          <div
  className={`producto ${
    producto.estado === "disponible"
      ? "productoDisponible"
      : "productoVendido"
  }`}
  key={producto.id}
>

            <img
  className="imagenObra"
  onClick={() => onVerDetalle(producto)}
  style={{ cursor: "pointer" }}
  src={
    producto.imagenes[0]?.startsWith("https://") &&
    producto.imagenes[0].includes(".private.blob.vercel-storage.com")
      ? `${import.meta.env.VITE_API_URL}/api/imagen?url=${encodeURIComponent(
          producto.imagenes[0]
        )}`
      : producto.imagenes[0]
  }
  alt={producto.nombre}
/>

            <div className="productoInfo">

             <h3
  onClick={() => onVerDetalle(producto)}
  style={{ cursor: "pointer" }}
>
  {producto.nombre}
</h3>
<p className={
  producto.estado === "disponible"
    ? "estadoDisponible"
    : "estadoVendido"
}>
  {producto.estado === "disponible"
    ? "DISPONIBLE"
    : "VENDIDA"}
</p>
              <p className="precio">
                $
                {producto.precio.toLocaleString("es-AR")}
              </p>

              <button
                type="button"
                onClick={() => onVerDetalle(producto)}
              >
                Ver detalle
              </button>

              {producto.estado === "disponible" ? (
                <button
                  type="button"
                  onClick={() => onAgregar(producto)}
                >
                  Agregar al carrito
                </button>
              ) : (
                <p className="productoVendido">
                 
                </p>
              )}

            </div>

          </div>
        ))}

      </div>

    </main>
  );
}

export default Productos;