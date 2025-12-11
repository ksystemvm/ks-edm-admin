import React, { useEffect, useState } from "react";
import { useRegisterApi } from "../hooks/useRegisterApi";
import type { Country } from "../models/register";

const CountryList: React.FC = () => {
  const [country, setCountry] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { getCountry } = useRegisterApi();

  useEffect(() => {
    const fetchCountry = async () => {
      try {
        setLoading(true);
        const data = await getCountry();
        setCountry(data);
      } catch (err: any) {
        setError(`Error al cargar datos: ${err.message}`);
      } finally {
        setLoading(false);
      }
    }
    fetchCountry();
  }, [getCountry]);

  if (loading) return <div>Cargando países...</div>
  if (error) return <div>Error: {error}</div>

  return (
    <div>
      <h2>Lista de Países</h2>
      <ul>
        {country.map((c) => (
          <li key={c.id}>{c.name} [{c.code}]</li>
        ))}
      </ul>
    </div>
  )

}

export default CountryList;