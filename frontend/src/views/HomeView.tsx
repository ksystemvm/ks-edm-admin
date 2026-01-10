import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Dashboard } from "../layouts/Dashboard";
import { useAuth } from "../core/context/AuthContext";
import { useConfig } from "../core/context/ConfigContext";
import Calenc


export const HomeView = () => {
  const { frontendPath } = useConfig();
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated && !isLoading) navigate(frontendPath("login"), { replace: true })
  }, [isAuthenticated, isLoading, navigate])

  return (
    <Dashboard>
      <div>
        <p>Home Page</p>

      </div>
    </Dashboard>
  )
}