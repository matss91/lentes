
function Header({ cantidadTotal, onAbrirLogin }) {
  return (
    <header className="header">

      <div className="logo">
        Arte Mandalas
      </div>

      <div className="carrito">
        🛒 {cantidadTotal}
      </div>

      <button onClick={onAbrirLogin}>
        Administrador
      </button>

    </header>
  );
}

export default Header;
