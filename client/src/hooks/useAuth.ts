import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type User } from "@shared/schema";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";


export function useAuth() {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(true);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);

  // Listen to Supabase auth changes (con fallback para evitar errores)
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Get initial session
        const { data: { session } } = await supabase.auth.getSession();
        setSupabaseUser(session?.user ?? null);
      } catch (error) {
        console.log('Supabase not configured');
        setSupabaseUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    try {
      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          setSupabaseUser(session?.user ?? null);

          // Invalidate queries when user logs in
          if (event === 'SIGNED_IN' && session?.user) {
            queryClient.invalidateQueries();
          }

          // Clear user data when user logs out
          if (event === 'SIGNED_OUT') {
            queryClient.clear();
          }
        }
      );

      return () => {
        subscription.unsubscribe();
      };
    } catch (error) {
      console.log('Supabase auth listener not available');
      return () => {};
    }
  }, [queryClient]);

  // Fetch user data from our API when authenticated
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    enabled: !!supabaseUser,
    retry: false,
  });

  const isAuthenticated = !!supabaseUser;

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error signing out:', error);
    }
    queryClient.clear();
  };


  return {
    user,
    supabaseUser,
    isAuthenticated,
    isLoading,
    signOut,
  };
}