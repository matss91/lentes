
function Header({ cantidadTotal, onAbrirLogin, onAbrirCarrito }) {
  return (
    <header className="header">

      <div className="logo">
        Arte Mandalas
      </div>


    <button className="carrito" onClick={onAbrirCarrito}>
  🛒
  <span>Carrito</span>
  <span className="contador">{cantidadTotal}</span>
</button>

    </header>
  );
}

export default Header;
