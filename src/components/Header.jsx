import "./Header.css";
function Header({
  cantidadTotal,
  onAbrirLogin,
  onAbrirCarrito,
  categorias = [],
}) {
  function irACategoria(categoria) {
    const id = `categoria-${categoria
      .toLowerCase()
      .replace(/\s+/g, "-")}`;

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <header className="header">

      <div className="logo">
        Arte Mandalas
      </div>

      <nav className="navegacionCategorias">
        {categorias.map((categoria) => (
          <button
            key={categoria}
            type="button"
            onClick={() => irACategoria(categoria)}
          >
            {categoria}
          </button>
        ))}
      </nav>

      {cantidadTotal > 0 && (
        <button
          className="carrito"
          onClick={onAbrirCarrito}
        >
          🛒
          <span>Carrito</span>
          <span className="contador">{cantidadTotal}</span>
        </button>
      )}

    </header>
  );
}

export default Header;

