
function CategoriasAdmin({
  categoriasExistentes,
  cargando,
  mensaje,
  onVolverAlMenu,
  onRenombrar,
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

      <h1>Administrar secciones</h1>

      <p>
        Desde acá podés cambiar el nombre o eliminar
        las secciones existentes.
      </p>

      {mensaje && <p>{mensaje}</p>}

      {categoriasExistentes.length === 0 ? (
        <p>No hay secciones creadas.</p>
      ) : (
        categoriasExistentes.map((cat) => (
          <div
            key={cat}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
              padding: "12px",
              border: "1px solid #ddd",
              marginBottom: "10px",
              borderRadius: "8px",
            }}
          >
            <strong>{cat}</strong>

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={() => onRenombrar(cat)}
                disabled={cargando}
                style={{
                  background: "#007bff",
                  color: "white",
                  border: "none",
                  padding: "8px 12px",
                  borderRadius: "5px",
                  cursor: "pointer",
                }}
              >
                Renombrar
              </button>

              <button
                type="button"
                onClick={() => onEliminar(cat)}
                disabled={cargando}
                style={{
                  background: "#dc3545",
                  color: "white",
                  border: "none",
                  padding: "8px 12px",
                  borderRadius: "5px",
                  cursor: "pointer",
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
        ))
      )}

    </div>
  );
}

export default CategoriasAdmin;
