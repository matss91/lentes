
import "./Header.css";

function crearSlug(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

function Header({
  cantidadTotal,
  onAbrirLogin,
  onAbrirCarrito,
  categorias = [],
}) {
  function irACategoria(categoria) {
    window.location.href = `/${crearSlug(categoria)}`;
  }

  function irAInicio() {
    window.location.href = "/";
  }

  return (
    <header className="header">

      <div
        className="logo"
        onClick={irAInicio}
        style={{ cursor: "pointer" }}
      >
        Arte Mandalas
      </div>

      <nav className="navegacionCategorias">

        <button
          type="button"
          onClick={irAInicio}
        >
          Inicio
        </button>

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
          <span className="contador">
            {cantidadTotal}
          </span>
        </button>
      )}

    </header>
  );
}

export default Header;
