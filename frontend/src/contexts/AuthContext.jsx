import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api, {
  clearAccessToken,
  getApiErrorMessage,
  storeAccessToken,
} from "@/lib/api";
import { toast } from "sonner";

const AuthContext = createContext(null);

const TOKEN_KEY = "accessToken";

function AuthProvider({ children }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore a session from a stored token on mount.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await api.get("/users/me");
        if (!cancelled && res.data?.data) {
          setUser(res.data.data);
        }
      } catch (error) {
        if (error?.name === "SessionExpired") {
          clearAccessToken();
        }
        // Session is invalid — stay logged out silently.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handleSessionExpired() {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
      navigate("/login", { replace: true });
    }

    window.addEventListener("stockwise:session-expired", handleSessionExpired);
    return () => window.removeEventListener("stockwise:session-expired", handleSessionExpired);
  }, [navigate, queryClient]);

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }) => {
      const res = await api.post("/auth/login", { email, password });
      const token = res.data?.data?.accessToken;
      const userInfo = res.data?.data?.user;
      if (!token || !userInfo) {
        throw new Error("Login failed: malformed response");
      }
      storeAccessToken(token);
      return userInfo;
    },
    onSuccess: (userInfo) => {
      setUser(userInfo);
      navigate("/dashboard");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/auth/register", payload);
      return res.data?.data;
    },
    onSuccess: () => {
      toast.success("Account created successfully. Please log in.");
      navigate("/login");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      // Best-effort server-side revocation; never blocks the UI.
      try {
        await api.post("/auth/logout");
      } catch {
        // ignore
      }
    },
    onSettled: () => {
      clearAccessToken();
      setUser(null);
      queryClient.clear();
      navigate("/login");
    },
  });

  const login = useCallback(
    (email, password) => loginMutation.mutateAsync({ email, password }),
    [loginMutation],
  );

  const register = useCallback(
    (payload) => registerMutation.mutateAsync(payload),
    [registerMutation],
  );

  const logout = useCallback(() => logoutMutation.mutate(), [logoutMutation]);

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    loginError: loginMutation.error,
    registerError: registerMutation.error,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthProvider;
