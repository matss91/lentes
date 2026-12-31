
function AdminMenu({
  onAgregarProducto,
  onAbrirProductos,
  onAbrirCategorias,
  onAbrirStock,
  onCambiarPassword,
  mensaje,
}) {
  return (
    <div className="adminMenu">

      <h1>Panel de administrador</h1>

      <p>
        Seleccioná qué tarea querés realizar.
      </p>

      <div className="adminMenuGrid">

        <button
          type="button"
          onClick={onAgregarProducto}
          className="adminMenuBoton"
        >
          + Agregar producto
        </button>

        <button
          type="button"
          onClick={onAbrirProductos}
          className="adminMenuBoton"
        >
          Editar / eliminar productos
        </button>

        <button
          type="button"
          onClick={onAbrirCategorias}
          className="adminMenuBoton"
        >
          Administrar secciones
        </button>

        <button
          type="button"
          onClick={onAbrirStock}
          className="adminMenuBoton"
        >
          Administrar stock
        </button>

        <button
          type="button"
          onClick={onCambiarPassword}
          className="adminMenuBoton"
        >
          Cambiar contraseña
        </button>

      </div>

      {mensaje && <p>{mensaje}</p>}

    </div>
  );
}

export default AdminMenu;