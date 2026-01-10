// ks-ui-core\src\hooks\useRole.ts
import { useAuth } from "../context/AuthContext";
import type { RoleUserType } from "../types";

export const useRole = () => {
  const { user, isAuthenticated } = useAuth();

  const role = user?.role ?? "USER";
  const isAdmin = user?.role === "ADMIN";
  const isManager = user?.role === "MANAGER";
  const isStaff = user?.role === "STAFF";
  const isUser = user?.role === "USER";
  const isOwner = user?.role === "OWNER";
  const isAuditor = user?.role === "AUDITOR";
  const isProfessional = user?.role === "PROFESSIONAL";

  const setAllRoles = ():RoleUserType[] => {
    return ["ADMIN", "MANAGER", "STAFF", "USER", "OWNER", "AUDITOR", "PROFESSIONAL"];
  }

  const setAdminRoles = ():RoleUserType[] => {
    return ["ADMIN", "OWNER"];
  }

  const setManageRoles = ():RoleUserType[] => {
    return ["MANAGER", "AUDITOR"];
  }

  return {
    user,
    role,
    isAuthenticated,
    isAdmin,
    isManager,
    isStaff,
    isUser,
    isOwner,
    isAuditor,
    isProfessional,
    setAllRoles,
    setAdminRoles,
    setManageRoles,
  };

};