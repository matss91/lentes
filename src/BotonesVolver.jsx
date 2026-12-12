
function BotonesVolver({
  onVolverCarrito,
  onVolverOpciones,
  deshabilitado = false,
}) {
  return (
    <div className="checkout-navegacion">

      <button
        type="button"
        className="boton-volver"
        onClick={onVolverCarrito}
        disabled={deshabilitado}
      >
        ← Volver al carrito
      </button>

      <button
        type="button"
        className="boton-volver"
        onClick={onVolverOpciones}
        disabled={deshabilitado}
      >
        ← Volver a las opciones
      </button>

    </div>
  );
}

export default BotonesVolver;
