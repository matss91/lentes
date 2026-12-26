
function CategoriasAdmin({
  categoriasExistentes,
  cargando,
  mensaje,
  onVolverAlMenu,
  onRenombrar,
  onEliminar,
  onSubir,
  onBajar,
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
        Podés cambiar el nombre, eliminar o modificar
        el orden de las secciones.
      </p>

      {mensaje && <p>{mensaje}</p>}

      {categoriasExistentes.length === 0 ? (
        <p>No hay secciones creadas.</p>
      ) : (
        categoriasExistentes.map((cat, indice) => (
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
            <strong>
              {indice + 1}. {cat}
            </strong>

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={() => onSubir(cat)}
                disabled={cargando || indice === 0}
              >
                ↑ Subir
              </button>

              <button
                type="button"
                onClick={() => onBajar(cat)}
                disabled={
                  cargando ||
                  indice === categoriasExistentes.length - 1
                }
              >
                ↓ Bajar
              </button>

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
