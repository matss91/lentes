

const API_URL = import.meta.env.VITE_API_URL;

function ProductosLista({
  productos,
  cargando,
  mensaje,
  onVolverAlMenu,
  onEditar,
  onEliminar,
  onCambiarDestacado,
}) {
  return (
    <div className="adminProductos">

      <button
        type="button"
        onClick={onVolverAlMenu}
        disabled={cargando}
      >
        ← Volver al menú
      </button>

      <h1>Administrar productos</h1>

      {mensaje && <p>{mensaje}</p>}

      {productos.length === 0 ? (
        <p>No hay productos cargados.</p>
      ) : (
        productos.map((producto) => {
          const porcentajeDescuento =
            producto.oferta &&
            Number(producto.precio) > 0 &&
            Number(producto.precioOferta) > 0
              ? Math.round(
                  ((Number(producto.precio) -
                    Number(producto.precioOferta)) /
                    Number(producto.precio)) *
                    100
                )
              : 0;

          return (
            <div
              key={producto.id}
              style={{
                border: "1px solid #ccc",
                padding: "15px",
                marginBottom: "15px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "15px",
                }}
              >
                <h3>{producto.nombre}</h3>

                <button
                  type="button"
                  onClick={() => onCambiarDestacado(producto)}
                  disabled={
                    cargando ||
                    producto.estado !== "disponible"
                  }
                  title={
                    producto.estado !== "disponible"
                      ? "Solo se pueden destacar obras disponibles"
                      : producto.destacado
                        ? "Quitar de destacados"
                        : "Marcar como destacado"
                  }
                  aria-label={
                    producto.destacado
                      ? "Quitar de destacados"
                      : "Marcar como destacado"
                  }
                  style={{
                    border: "none",
                    background: "transparent",
                    fontSize: "30px",
                    cursor:
                      producto.estado === "disponible"
                        ? "pointer"
                        : "not-allowed",
                    opacity:
                      producto.estado === "disponible" ? 1 : 0.4,
                  }}
                >
                  {producto.destacado ? "⭐" : "☆"}
                </button>
              </div>

              <p>
                <strong>Precio:</strong>{" "}
                {producto.oferta ? (
                  <>
                    <span
                      style={{
                        textDecoration: "line-through",
                        color: "#888",
                        marginRight: "8px",
                      }}
                    >
                      ${producto.precio}
                    </span>

                    <strong style={{ color: "#16803c" }}>
                      ${producto.precioOferta}
                    </strong>

                    {porcentajeDescuento > 0 && (
                      <span style={{ color: "#16803c" }}>
                        {" "}({porcentajeDescuento}% de descuento)
                      </span>
                    )}
                  </>
                ) : (
                  `$${producto.precio}`
                )}
              </p>

              <p>
                <strong>Categoría:</strong>{" "}
                {producto.categoria || "Sin categoría"}
              </p>

              <p>
                <strong>Descripción:</strong>{" "}
                {producto.descripcion || "Sin descripción"}
              </p>

              <div>
                <strong>Características:</strong>

                {producto.caracteristicas?.length > 0 ? (
                  <div>
                    {producto.caracteristicas.map((item, index) => (
                      <div key={index}>
                        <strong>{item.nombre}:</strong>{" "}
                        {item.valor}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Esta obra no tiene características.</p>
                )}
              </div>

              <p>
                <strong>Imágenes:</strong>{" "}
                {producto.imagenes?.length || 0}
              </p>

              {producto.imagenes?.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginTop: "10px",
                    marginBottom: "15px",
                  }}
                >
                  {producto.imagenes.map((url, index) => (
                    <img
                      key={index}
                      src={`${API_URL}/api/imagen?url=${encodeURIComponent(url)}`}
                      alt={`${producto.nombre} ${index + 1}`}
                      style={{
                        width: "120px",
                        height: "120px",
                        objectFit: "cover",
                        borderRadius: "8px",
                        border: "1px solid #ccc",
                      }}
                    />
                  ))}
                </div>
              )}

              <button
                type="button"
                className="botonEditarObra"
                onClick={() => onEditar(producto)}
                disabled={cargando}
              >
                Editar
              </button>

              <button
                type="button"
                className="botonEliminarObra"
                onClick={() => onEliminar(producto.id)}
                disabled={cargando}
              >
                Eliminar
              </button>

            </div>
          );
        })
      )}

    </div>
  );
}

export default ProductosLista;
