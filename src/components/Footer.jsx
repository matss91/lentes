

import "./footer.css";

function Footer({ abrirLogin }) {
  return (
    <footer>
      <p>
        © Since 2026{" "}
        <button
          className="loginFooter"
          onClick={abrirLogin}
        >
          Since
        </button>
      </p>

      <p>Pagos seguros con Mercado Pago</p>

      <div className="redesSociales">
        <a
          href="https://www.facebook.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="redSocial facebook"
        >
          Facebook
        </a>

        <a
          href="https://wa.me/5491100000000"
          target="_blank"
          rel="noopener noreferrer"
          className="redSocial whatsapp"
        >
          WhatsApp
        </a>

        <a
          href="https://www.instagram.com"
          target="_blank"
          rel="noopener noreferrer"
          className="redSocial instagram"
        >
          Instagram
        </a>
      </div>
    </footer>
  );
}

export default Footer;
