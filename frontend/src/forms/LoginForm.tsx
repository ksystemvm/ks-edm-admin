import React, { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { FaSpinner } from "react-icons/fa";
import { useNavigate } from 'react-router-dom';
import { useAuth } from "../core/context/AuthContext";
import { useFormField } from "../core/hooks/useFormField";
import { Input } from "../components/Inputs/Input";
import { ButtonSection } from "../components/Buttons/ButtonSection";

interface LoginFormProps {
  label?: {
    form?: string;
    button?: string;
  }
  routes?: {
    success?: string;
    failed?: string;
  }
}

export const LoginForm: React.FC<LoginFormProps> = ({
  label, routes
}) => {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const inputUsername = React.useRef<HTMLInputElement>(null);
  const inputPassword = React.useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const username = useFormField<string>("", 
    (val: string) => (val.length > 0 && val.length < 3) ? "El usuario debe tener al menos 3 caracteres" : null
  );
  const password = useFormField<string>("", 
    (val: string) => (val.length > 0 && val.length < 6) ? "La contraseña debe tener al menos 6 caracteres" : null
  );

  const handleReset = () => {
    username.onChange("");
    password.onChange("");
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!username.error && !password.error) {
        await login({
          username: username.value, 
          password: password.value
        })
        navigate(routes?.success ?? "/", { replace: true })
      }
    } catch {
      console.error("Credenciales inválidas")
      navigate(routes?.failed ?? "/login/error", { replace: true })
    }
  }

  return (
    <form onSubmit={handleSubmit}>

      {/* Titulo del Formulario */}
      <h2>{label?.form ?? "Inicio de Sesión"}</h2>

      {/* Username */}
      <Input
        type="text"
        id="idUsername"
        name="username"
        label="Nombre del Usuario"
        placeholder="Usuario"
        required
        ref={inputUsername}
        error={username.error}
        helperText='Ingresar el nombre del usuario'
        title="Ingresar el nombre del usuario"
        value={username.value}
        onChange={(e) => username.onChange(e.target.value)}
      />

      {/* Password */}
      <Input
        type={showPassword ? "text" : "password"}
        id="idPassword"
        name="password"
        label="Contraseña del Usuario"
        placeholder="Contraseña"
        required
        ref={inputPassword}
        error={password.error}
        helperText='Ingresar la contraseña del usuario'
        title="Ingresar la contraseña del usuario"
        value={password.value}
        onChange={(e) => password.onChange(e.target.value)}
        rightButton={{
          variant: "default",
          type: "button",
          children: (showPassword ? (<FaEyeSlash size={24}/>) : (<FaEye size={24}/>) ),
          onClick: () => {setShowPassword(!showPassword); console.log(showPassword);},
        }}
      />
      {/* Botones */}
      <ButtonSection
        buttons={[
          { 
            id: "btnReset",
            children: "Limpiar", 
            type: "reset", 
            variant: "secondary",
            title: "Limpiar",
            onClick: handleReset,
          },
          {
            id: "btnLogin",
            children: (
              <>
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <FaSpinner className="animate-spin" />
                    Cargando...
                  </span>
                ) : (
                  "Acceder al Sistema"
                )}
              </>
            ),
            type: "submit",
            variant: "primary",
            title: "Acceder al Sistema",
          }
        ]}      
      />
    </form>

  )
}

