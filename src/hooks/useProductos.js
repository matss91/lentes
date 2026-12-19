
import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL;

function useProductos() {
  const [productos, setProductos] = useState([]);
  

  useEffect(() => {
    fetch(`${API_URL}/api/obras`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("No se pudieron cargar las obras");
        }

        return res.json();
      })
      .then((data) => {
        if (!data.ok || !Array.isArray(data.obras)) {
          throw new Error("La respuesta de MongoDB no es válida");
        }

        setProductos(data.obras);
      })
      .catch((error) => {
        console.error("Error cargando obras:", error);
      });
  }, []);

  return {
    productos,
    setProductos,
  };
}

export default useProductos;
