import { API_BASE_URL } from "../lib/api";
import axios from "axios";
import React, {
  createContext,
  useState,
  useContext,
  useEffect,
} from "react";

const userContext = createContext();

const AuthContext = ({children}) => {
  const [user , setUser] = useState(null);
  const [loading , setLoading] = useState(true);
  
  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    const verifyUser = async () => {
      if (inFlight) return;
      inFlight = true;
      const token = localStorage.getItem("token");
      try {
        if (!token) {
          if (!disposed) setUser(null);
          return;
        }
        const response = await axios.get(`${API_BASE_URL}/api/auth/verify`, {
          headers: { Authorization: `Bearer ${token}` }, timeout: 10000,
        });
        if (!disposed && localStorage.getItem("token") === token && response.data.success) {
          setUser(response.data.user);
        }
      } catch (error) {
        if (!disposed && localStorage.getItem("token") === token && [401, 403].includes(error.response?.status)) {
          setUser(null);
          localStorage.removeItem("token");
        }
      } finally {
        inFlight = false;
        if (!disposed) setLoading(false);
      }
    };
    const refreshVisibleUser = () => { if (!document.hidden) verifyUser(); };
    verifyUser();
    // Apply admin permission changes without requiring the user to sign out.
    const timer = window.setInterval(refreshVisibleUser, 30000);
    window.addEventListener("focus", refreshVisibleUser);
    document.addEventListener("visibilitychange", refreshVisibleUser);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisibleUser);
      document.removeEventListener("visibilitychange", refreshVisibleUser);
    };
  }, []);

  const login = (user) =>{
     setUser(user)
  }
  const logout = () =>{
     setUser(null)
     localStorage.removeItem("token")
  }
  return (
    <userContext.Provider value={{user , login , logout , loading , }}>
      {children}
    </userContext.Provider>
  )
}

export const useAuth = () => useContext(userContext);
export default AuthContext;
