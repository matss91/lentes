
import { useState, useEffect, useCallback } from "react";

const API_URL = import.meta.env.VITE_API_URL;

function useProductos() {
  const [productos, setProductos] = useState([]);
  const [ordenCategorias, setOrdenCategorias] = useState([]);

  const cargarProductos = useCallback(async () => {
    try {
      const respuesta = await fetch(`${API_URL}/api/obras`, {
        cache: "no-store",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudieron cargar las obras");
      }

      const data = await respuesta.json();

      if (!data.ok || !Array.isArray(data.obras)) {
        throw new Error("La respuesta de MongoDB no es válida");
      }

      setProductos(data.obras);

      setOrdenCategorias(
        Array.isArray(data.ordenCategorias)
          ? data.ordenCategorias
          : []
      );

    } catch (error) {
      console.error("Error cargando obras:", error);
    }
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  return {
    productos,
    ordenCategorias,
    cargarProductos,
  };
}

export default useProductos;
