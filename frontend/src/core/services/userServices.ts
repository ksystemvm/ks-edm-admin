// import { useApi } from "../hooks/useApi";
// import type { UserType } from "../types";

// export const useUserService = () => {
//   const api = useApi();

//   const getUserProfile = async (data: UserType) => {
//     const res = await api.get(`accounts/user/${data.id}/profile`);
//     return res.data;
//   };

//   const updateUserProfile = async (data: UserType) => {
//     const res = await api.put(`accounts/user/${data.id}`, data);
//     return res.data;
//   };

//   return { getUserProfile, updateUserProfile };
// };


/*
EJEMPLO DE USO

import { useEffect, useState } from "react";
import { useUserService } from "../services/userService";

export const Profile = () => {
  const { getMe, updateMe } = useUserService();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    getMe().then(setUser);
  }, []);

  const handleSave = () => {
    updateMe({ phone: "123456789" }).then(setUser);
  };

  return (
    <div>
      <h1>Perfil</h1>
      {user && <p>Hola {user.username}</p>}
      <button onClick={handleSave}>Guardar</button>
    </div>
  );
};

*/