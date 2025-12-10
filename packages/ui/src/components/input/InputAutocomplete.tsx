import React from 'react';
import { useState, useMemo } from 'react';

interface Item {
  id: string | number;
  label: string;
}

interface AutocompleteProps {
  data: Item[];
  placeholder?: string;
  onSelect: (item: Item) => void;
}

export const InputAutocomplete: React.FC<AutocompleteProps> = ({ data, placeholder, onSelect }) => {
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const filteredItems = useMemo(() => {
    if (searchText.length < 2) return [];

    const normalizedSearch = searchText.toLowerCase().trim();

    return data
      .filter(item => item.label.toLowerCase().includes(normalizedSearch))
      .slice(0, 10);
  }, [searchText, data])

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchText(value);
    setShowDropdown(value.length > 0);
  }

  const handleItemClick = (item: Item) => {
    setSearchText(item.label);
    onSelect(item);
    setShowDropdown(false);
  }

  return (
    <div className='relative w-full'>
      <input 
        type="text" 
        placeholder={placeholder}
        value={searchText}
        onChange={handleInputChange}
        onBlur={() => {
          setTimeout(() => setShowDropdown(false), 150);
        }}
        onFocus={() => {
          if (searchText.length > 0) setShowDropdown(true);
        }}
        className='w-full'
      />
      
      {showDropdown && filteredItems.length > 0 && (
        <ul
          className={`absolute top-full left-0 right-0 z-1000 w-full sm:max-w-80 list-none border border-zinc-200 max-h-48 shadow`} 
        >
          {filteredItems.map(item => (
            <li
              key={item.id}
              onClick={() => handleItemClick(item)}
              className={`py-2 px-3 cursor-pointer hover:bg-zinc-100`}
            >
              {item.label}
            </li>
          ))}
        </ul>
      )}

      {showDropdown && filteredItems.length === 0 && searchText.length >= 2 && (
        <div className={`py-2 px-3 bg-white border border-zinc-200`}>
          No se encontraron coincidencias.
        </div>
      )}
    </div>
  )
}


/*

// Datos de ejemplo para clientes
const mockClients: Item[] = [
  { id: 1, label: 'Cliente A S.A.' },
  { id: 2, label: 'Industrias B C.A.' },
  { id: 3, label: 'Servicios de C Ltda.' },
  // ... más clientes
];

const FormularioPadre = () => {
  const [selectedClient, setSelectedClient] = useState<Item | null>(null);

  const handleClientSelection = (client: Item) => {
    setSelectedClient(client);
    console.log('Cliente seleccionado:', client);
    // Aquí podrías actualizar el estado final del formulario
  };

  return (
    <form>
      <h3>Seleccionar Cliente</h3>
      <AutocompleteInput
        data={mockClients}
        placeholder="Escriba el nombre del cliente..."
        onSelect={handleClientSelection}
      />
      {selectedClient && (
        <p>Cliente ID: **{selectedClient.id}** ({selectedClient.label})</p>
      )}
      {/* Otros campos del formulario *//*} 
    </form>
  );
};

*/