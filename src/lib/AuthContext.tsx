import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, initAuth, googleSignIn, googleLogout, auth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from './firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  accessToken: string | null;
  login: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Monitor Firebase Auth state (General)
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      // If we already have an accessToken (from a recent login), don't wipe it
      // But if we're just loading, we don't have it yet.
      setLoading(false);
    });

    // 2. Try to recover Google Token (Optional)
    const unsubscribeGoogle = initAuth(
      (u, token) => {
        setAccessToken(token);
      },
      () => {
        setAccessToken(null);
      }
    );

    return () => {
      unsubscribeAuth();
      unsubscribeGoogle();
    };
  }, []);

  const login = async () => {
    setLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, pass);
      setUser(result.user);
      setAccessToken(null); // No Google token for email login
    } finally {
      setLoading(false);
    }
  };

  const signupWithEmail = async (email: string, pass: string, name: string) => {
    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(result.user, { displayName: name });
      setUser({ ...result.user, displayName: name } as User);
      setAccessToken(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await googleLogout();
    setUser(null);
    setAccessToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, accessToken, login, loginWithEmail, signupWithEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
