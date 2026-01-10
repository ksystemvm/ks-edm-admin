// ks-ui-core\src\hooks\useAuth.ts

// import { useEffect, useState } from "react";
// import { authDecodeAccessToken, type TokenPayload } from "../utils/authDecodeTokens";
// import { useUserQueryMe } from "../services/userQueries";
// import { useLoginMutation } from "../services/authMutations";
// import { useConfig } from "../context/ConfigContext";

// export const useAuth = () => {
//   const [tokenPayload, setTokenPayload] = useState<TokenPayload | null>(null);
//   const { data: user, refetch } = useUserQueryMe({ options: {enabled: false} });
//   const { getToken, setAuthData, delAuthData } = useConfig()
//   const loginMutation = useLoginMutation();
  
//   useEffect(() => {
//     const token = getToken();
//     if (!token) return;
//     try {
//       const decoded = authDecodeAccessToken(token);
//       setTokenPayload(decoded);
//       refetch();
//     } catch {
//       delAuthData();
//       setTokenPayload(null);
//     }
//   }, [refetch]);

//   const login = (
//     creds: { username: string; password: string },
//     opts?: { onSuccess?: () => void; onError?: () => void }
//   ) => {
//     loginMutation.mutate(creds, {
//       onSuccess: (data) => {
//         setAuthData({data: {token: data.access, refreshToken: data.refresh}})
//         const decoded = authDecodeAccessToken(data.access);
//         setTokenPayload(decoded);
//         refetch();
//         opts?.onSuccess?.();
//       },
//       onError: () => {
//         opts?.onError?.();
//       },
//     });
//   };

//   const logout = () => {
//     delAuthData()
//     setTokenPayload(null);
//   };

//   return {
//     login,
//     logout,
//     user,
//     role: tokenPayload?.role ?? "",
//     userId: tokenPayload?.user_id,
//     isAuthenticated: !!tokenPayload,
//     isLoadingAuth: loginMutation.isPending,
//   };
// };

// import { useState, useEffect } from "react";
// import { authDecodeAccessToken, TokenPayload } from "../utils/authDecodeTokens";
// import { useUserQueryMe } from "../services/userQueries";
// import { CallbacksType, CredentialsType, useLoginMutation } from "../services/useAuthMutations";
// import { getAuthData, setAuthData, clearAuthData, getAuthToken } from '../utils/authUtils';
// import { AuthData } from "../types";


// export const useAuth = () => {
//   const [tokenPayload, setTokenPayload] = useState<TokenPayload | null>(null);

//   const { data: userData, refetch  } = useUserQueryId({id: 0, options:{ enabled: false }})
//   const loginMutation = useLoginMutation();

//   const login = (credentials: CredentialsType, callbacks?: CallbacksType) => {
//     loginMutation.mutate(credentials, {
//       onSuccess: (data) => {
//         localStorage.setItem("access", data.access);
//         localStorage.setItem("refresh", data.refresh);

//         const decoded = authDecodeAccessToken(data.access);
//         setTokenPayload(decoded);

//         refetch();

//         callbacks?.onSuccess?.();
//       },
//       onError: () => {
//         callbacks?.onError?.();
//       },
//     });
//   };

//   const logout = () => {
//     localStorage.removeItem("access");
//     localStorage.removeItem("refresh");
//     setTokenPayload(null);
//   };

//   return {
//     login,
//     logout,
//     user,
//     role: tokenPayload?.role,
//     userId: tokenPayload?.user_id,
//     isAuthenticated: !!tokenPayload,
//     isLoading: loginMutation.isPending,
//   };
// };