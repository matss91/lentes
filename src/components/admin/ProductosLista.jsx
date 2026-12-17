
const API_URL = import.meta.env.VITE_API_URL;

function ProductosLista({
  productos,
  cargando,
  mensaje,
  onVolverAlMenu,
  onEditar,
  onEliminar,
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
        productos.map((producto) => (
          <div
            key={producto.id}
            style={{
              border: "1px solid #ccc",
              padding: "15px",
              marginBottom: "15px",
            }}
          >
            <h3>{producto.nombre}</h3>

            <p>
              <strong>Precio:</strong> ${producto.precio}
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
        ))
      )}

    </div>
  );
}

export default ProductosLista;
