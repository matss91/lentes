
import { useState } from "react";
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
  const [menuAbierto, setMenuAbierto] = useState(false);

  function irACategoria(categoria) {
    window.location.href = `/${crearSlug(categoria)}`;
  }

  function irAInicio() {
    window.location.href = "/";
  }

  function navegarInicio() {
    setMenuAbierto(false);
    irAInicio();
  }

  function navegarCategoria(categoria) {
    setMenuAbierto(false);
    irACategoria(categoria);
  }

  return (
    <header className="header">

      {/* BOTÓN HAMBURGUESA - SOLO MÓVIL */}
      <button
        className="botonMenu"
        type="button"
        onClick={() => setMenuAbierto(!menuAbierto)}
        aria-label="Abrir menú de categorías"
        aria-expanded={menuAbierto}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* LOGO */}
      <div
        className="logo"
        onClick={irAInicio}
        style={{ cursor: "pointer" }}
      >
        Arte Mandalas
      </div>

      {/* NAVEGACIÓN DESKTOP */}
      <nav className="navegacionCategorias">

        <button type="button" onClick={irAInicio}>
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

      {/* CARRITO */}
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

      {/* MENÚ MÓVIL */}
      <div
        className={`menuMovil ${menuAbierto ? "menuMovilAbierto" : ""}`}
      >

        <button
          type="button"
          onClick={navegarInicio}
        >
          Inicio
        </button>

        {categorias.map((categoria) => (
          <button
            key={categoria}
            type="button"
            onClick={() => navegarCategoria(categoria)}
          >
            {categoria}
          </button>
        ))}

      </div>

      {/* FONDO PARA CERRAR EL MENÚ */}
      {menuAbierto && (
        <div
          className="fondoMenu"
          onClick={() => setMenuAbierto(false)}
        />
      )}

    </header>
  );
}

export default Header;
