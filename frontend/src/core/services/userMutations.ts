// import { useMutation, useQueryClient } from "@tanstack/react-query";
// import { useApi } from "../hooks/useApi";
// import type { UserType } from "../types";

// export const useUpdateMeMutation = () => {
//   const api = useApi();
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: (data: Partial<UserType>) =>
//       api.put<UserType>(`/accounts/user/me/`, data),

//     onSuccess: (data) => {
//       // Actualiza cache de ["user", "me"] con nueva info
//       queryClient.setQueryData(["user", "me"], data);
//       // o invalidar para refetch:
//       // queryClient.invalidateQueries({ queryKey: ["user", "id"] });
//     },
//   });
// };

/*
EJEMPLO DE USO

import { useUserMeQuery } from "../services/useUserQueries";
import { useUpdateMeMutation } from "../services/useUserMutations";

export const ProfileEdit = () => {
  const { data: user } = useUserMeQuery();
  const { mutate: updateMe, isPending } = useUpdateMeMutation();

  const handleSave = () => {
    updateMe({ phone: "123456789", bio: "Nuevo perfil" });
  };

  return (
    <div>
      <h1>Editar perfil</h1>
      <p>Usuario: {user?.username}</p>
      <button onClick={handleSave} disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar"}
      </button>
    </div>
  );
};

*/