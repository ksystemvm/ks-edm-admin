// ks-ui-core\src\services\useAuthMutations.ts

// import { useMutation } from "@tanstack/react-query";
// import { useApi } from "../hooks/useApi";
// import type { UserType } from "../types"; 



// export const useLoginMutation = () => {
//   const api = useApi();

//   return useMutation({
//     mutationFn: (payload: LoginPayload) =>
//       api.post<AuthResponse>("/auth/login/", payload),
//   });
// };

// import { useMutation, useQueryClient } from "@tanstack/react-query";
// import { useApi } from "../hooks/useApi";
// // import { useConfig } from "../context/ConfigContext";
// import type { UserType } from "../types";

// export interface AuthResponse {
//   access: string;
//   refresh?: string;
//   user: UserType;
// }

// export interface LoginPayload {
//   username: string;
//   password: string;
// }

// export interface CallbacksType {
//   onError?: () => void;
//   onSuccess?: () => void;
// }

// export const useLoginMutation = () => {
//   const api = useApi();
//   const queryClient = useQueryClient();
//   const { setAuthData } = useConfig();

//   return useMutation({
//     mutationFn: (payload: LoginPayload) =>
//       api.post("auth/login/", payload),

//     onSuccess: (data) => {
//       setAuthData({
//         data: {
//           token: data.access,
//           refreshToken: data.refresh,
//         }
//       });
//       queryClient.setQueryData(["user", "me"], data.user);
//     }
//   });
// }

/*
  ejemplo en form login

import { useLoginMutation } from "../services/useAuthMutations";
import { useState } from "react";

export const LoginForm = () => {
  const { mutate: login, isPending, isError } = useLoginMutation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ username, password });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Usuario"
      />
      <input
        value={password}
        type="password"
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Contraseña"
      />
      <button disabled={isPending}>
        {isPending ? "Ingresando..." : "Ingresar"}
      </button>
      {isError && <p>Error de autenticación</p>}
    </form>
  );
};

*/