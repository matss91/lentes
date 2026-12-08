
function Header({ cantidadTotal, onAbrirLogin, onAbrirCarrito }) {
  return (
    <header className="header">

      <div className="logo">
        Arte Mandalas
      </div>

      <button onClick={onAbrirLogin}>
        Administrador
      </button>

      <button className="carrito" onClick={onAbrirCarrito}>
        🛒 {cantidadTotal}
      </button>

    </header>
  );
}

export default Header;
