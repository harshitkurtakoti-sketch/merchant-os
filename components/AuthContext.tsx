'use client';

import React, { createContext, useContext, useEffect, useState, useTransition } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { readStoredJson, writeStoredJson, removeStoredKey } from '@/lib/hooks/useStoredJson';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

export interface BusinessProfile {
  businessId: string;
  businessName: string;
  category: 'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services';
  monthlyTurnover: number;
  initialCash: number;
  monthlyOpex: number;
  customerCreditDays: number;
  supplierTermsDays: number;
  ownerName?: string;
  initializedAt?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  businessId: string;
  businessName: string;
  businessProfile: BusinessProfile;
  setBusinessId: (id: string, name?: string) => void;
  updateBusinessProfile: (profile: Partial<BusinessProfile>) => void;
  signOut: () => Promise<void>;
  signInDemo: (email?: string, name?: string) => void;
}

const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  businessId: 'biz_rukmini_store',
  businessName: "Rukmini's Kirana & General Store",
  category: 'retail',
  monthlyTurnover: 450000,
  initialCash: 245000,
  monthlyOpex: 89000,
  customerCreditDays: 14,
  supplierTermsDays: 30,
  ownerName: undefined,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, startTransition] = useTransition();

  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>(DEFAULT_BUSINESS_PROFILE);

  useEffect(() => {
    let mounted = true;

    // Sync business profile from persistent local store on client mount
    const stored = readStoredJson<Partial<BusinessProfile>>('merchantos_twin_profile');
    if (stored && stored.businessName) {
      setBusinessProfile({ ...DEFAULT_BUSINESS_PROFILE, ...stored, businessId: stored.businessId || 'biz_rukmini_store' });
    }

    async function initAuth() {
      try {
        if (isSupabaseConfigured()) {
          const { data: { session } } = await supabase.auth.getSession();
          if (!mounted) return;

          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email ?? '',
              name: session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'Merchant',
            });
          } else {
            // Check local demo session
            const localSession = readStoredJson<{ email?: string; name?: string; id?: string }>('merchantos_session');
            if (localSession?.email) {
              setUser({
                id: localSession.id || 'demo_user_1',
                email: localSession.email,
                name: localSession.name || 'Demo Merchant',
              });
            } else {
              setUser(null);
            }
          }

          const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              setUser({
                id: session.user.id,
                email: session.user.email ?? '',
                name: session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'Merchant',
              });
            } else {
              const localSession = readStoredJson<{ email?: string; name?: string; id?: string }>('merchantos_session');
              if (localSession?.email) {
                setUser({
                  id: localSession.id || 'demo_user_1',
                  email: localSession.email,
                  name: localSession.name || 'Demo Merchant',
                });
              } else {
                setUser(null);
              }
            }
          });

          return () => {
            authListener.subscription.unsubscribe();
          };
        } else {
          // Supabase is unconfigured -> fallback to demo / local session
          const localSession = readStoredJson<{ email?: string; name?: string; id?: string }>('merchantos_session');
          if (localSession?.email) {
            setUser({
              id: localSession.id || 'demo_user_1',
              email: localSession.email,
              name: localSession.name || 'Merchant',
            });
          } else {
            // Default demo user
setUser({
              id: 'usr_demo_01',
              email: 'demo@merchantos.in',
              name: 'Demo Merchant',
            });
          }
        }
      } catch (err) {
        console.warn('Auth initialization error:', err);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const setBusinessId = (id: string, name?: string) => {
    startTransition(() => {
      setBusinessProfile((prev) => {
        const next = {
          ...prev,
          businessId: id,
          businessName: name ?? prev.businessName,
        };
        writeStoredJson('merchantos_twin_profile', next);
        return next;
      });
    });
  };

  const updateBusinessProfile = (profile: Partial<BusinessProfile>) => {
    startTransition(() => {
      setBusinessProfile((prev) => {
        const next = {
          ...prev,
          ...profile,
        };
        writeStoredJson('merchantos_twin_profile', next);
        return next;
      });
    });
  };

  const signOut = async () => {
    try {
      if (isSupabaseConfigured()) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    removeStoredKey('merchantos_session');
    removeStoredKey('merchantos_phone_session');
    setUser(null);
  };

  const signInDemo = (email = '', name = '') => {
    const demoName = name || email?.split('@')[0] || 'Merchant';
    const demoUser: AuthUser = {
      id: `demo_${Date.now()}`,
      email,
      name: demoName,
    };
    writeStoredJson('merchantos_session', demoUser);
    setUser(demoUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        businessId: businessProfile.businessId,
        businessName: businessProfile.businessName,
        businessProfile,
        setBusinessId,
        updateBusinessProfile,
        signOut,
        signInDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function useBusiness() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useBusiness must be used within an AuthProvider');
  }
  return {
    businessId: context.businessId,
    businessName: context.businessName,
    businessProfile: context.businessProfile,
    setBusinessId: context.setBusinessId,
    updateBusinessProfile: context.updateBusinessProfile,
  };
}
