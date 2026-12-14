
import "./productos.css";

function Productos({
  productos,
  categorias,
  categoriaFiltro = null,
  onVerDetalle,
  onAgregar,
}) {
  // Mostrar todas las categorías o solamente la seleccionada
  const categoriasVisibles = categoriaFiltro
    ? categorias.filter(
        (categoria) => categoria === categoriaFiltro
      )
    : categorias;

  // Agrupar productos por categoría
  const productosPorCategoria = categoriasVisibles.map(
    (categoria) => ({
      nombre: categoria,
      productos: productos.filter(
        (producto) =>
          producto.categoria?.trim() === categoria
      ),
    })
  );

  return (
    <main id="productos">

      <h2>
        {categoriaFiltro || "Nuestras obras"}
      </h2>

      {productosPorCategoria.map((grupo) => (
        <section
          key={grupo.nombre}
          id={`categoria-${grupo.nombre
            .toLowerCase()
            .replace(/\s+/g, "-")}`}
          className="seccionCategoria"
        >

          {!categoriaFiltro && (
            <h2 className="tituloCategoria">
              {grupo.nombre}
            </h2>
          )}

          <div className="productos">

            {grupo.productos.map((producto) => (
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
                    producto.imagenes?.[0]?.startsWith("https://") &&
                    producto.imagenes[0].includes(
                      ".private.blob.vercel-storage.com"
                    )
                      ? `${import.meta.env.VITE_API_URL}/api/imagen?url=${encodeURIComponent(
                          producto.imagenes[0]
                        )}`
                      : producto.imagenes?.[0]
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

                </div>
              </div>
            ))}

          </div>

        </section>
      ))}

    </main>
  );
}

export default Productos;

