
function Header({ cantidadTotal, onAbrirLogin }) {
  return (
    <header className="header">

      <div className="logo">
        Arte Mandalas
      </div>

      

      <button onClick={onAbrirLogin}>
        Administrador
      </button>
<div className="carrito">
        🛒 {cantidadTotal}
      </div>
    </header>
  );
}

export default Header;
