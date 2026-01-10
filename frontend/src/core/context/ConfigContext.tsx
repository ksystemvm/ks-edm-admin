// ks-ui-core/src/context/ConfigContext.tsx

import React, { createContext, useContext } from "react";
import type { RoleUserType } from "../types";
import { useStyles, type StylesProps } from "../hooks/useStyles";

interface RoutePath {
  name: string;
  path: string;
}

export interface ConfigContextType {
  BASE_URL: string;
  BASE_APP: string; // Key para localStorage (ej: 'RENTAL_APP')
  TOKEN_ENDPOINT: string;
  THEME: "dark" | "light";
  ROLES_ALLOWED: RoleUserType[];
  FRONTEND_PATHS: RoutePath[];
  BACKEND_PATHS: RoutePath[];
  DEFAULT_INFO: {
    appName: string;
    appDisplay: string;
    appOwner?: string;
    appVersion?: string;
    appDeveloper?: string;
    appCopyright?: string;
  }
  DEFAULT_PATHS: {
    login: string,
    token: string,
    refresh: string,
    me: string,
  }
}

export interface ConfigContextProps extends ConfigContextType {
  STYLES: {
    load: () => StylesProps;
    custom: (customStyles: StylesProps, replace: boolean) => void;
  }
  frontendPath: (pathName: string) => string;
  backendPath: (pathName: string, pathOptional?: string) => RoutePath;
}

export interface ConfigProviderProps {
  children: React.ReactNode;
  config: ConfigContextType;
}

const ConfigContext = createContext<ConfigContextProps | null>(null);

export const ConfigProvider: React.FC<ConfigProviderProps> = ({ 
  children, config
}) => {

  const { styles, setCustomStyles } = useStyles();
  
  const frontendPath = (pathName: string): string => {
    const path = config.FRONTEND_PATHS.find(p => p.name === pathName);
    return path?.path ? path.path : "/"
  }

  const backendPath = (pathName: string, pathOptional?: string): RoutePath => {
    const path = config.BACKEND_PATHS.find(p => p.name === pathName);
    return path ? path : pathOptional ? {name: pathName, path: pathOptional} : {name: "", path: ""};
  } 

  const loadStyles = () => {
    return styles;
  }
 
  const customStyles = (customStyles: StylesProps, replace: boolean) => {
    setCustomStyles(customStyles, replace);
  }

  const value: ConfigContextProps = {
    BASE_APP: config.BASE_APP,
    BASE_URL: config.BASE_URL,
    TOKEN_ENDPOINT: config.TOKEN_ENDPOINT,
    THEME: config.THEME,
    ROLES_ALLOWED: config.ROLES_ALLOWED,
    FRONTEND_PATHS: config.FRONTEND_PATHS,
    BACKEND_PATHS: config.BACKEND_PATHS,
    DEFAULT_PATHS: config.DEFAULT_PATHS,
    DEFAULT_INFO: config.DEFAULT_INFO,
    STYLES: {
      load: loadStyles,
      custom: customStyles,
    },
    frontendPath: frontendPath,
    backendPath: backendPath,
  }

  return (
    <ConfigContext.Provider value={value}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error("useConfig must be used inside ConfigProvider");
  return ctx;
};