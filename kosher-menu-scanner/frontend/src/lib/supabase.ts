import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const isConfigured: boolean = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your_supabase_anon_public_key')
);

// Initialize client only if valid configuration is present
export const supabase: SupabaseClient | null = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/**
 * Sign in with Google OAuth using Supabase Auth.
 */
export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  if (!supabase) {
    return {
      error: new Error(
        'הגדרות Supabase אינן מוזנות עדיין. אנא הגדר את קובץ .env.local עם מפתחות Supabase או השתמש במצב אורח.'
      ),
    };
  }

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/` : undefined,
      },
    });

    if (error) {
      if (error.message.includes('not enabled') || error.message.includes('Unsupported provider')) {
        return {
          error: new Error(
            'ספק ההתחברות של Google טרם הופעל בלוח הבקרה של Supabase. עבור אל Authentication -> Providers -> Google והפעל אותו, או התחבר באמצעות דוא"ל.'
          ),
        };
      }
      return { error: new Error(error.message) };
    }

    return { error: null };
  } catch (err: any) {
    return { error: err as Error };
  }
}

/**
 * Sign in with Email Magic Link (OTP) - Works out of the box in Supabase without Google Cloud setup!
 */
export async function signInWithEmailOtp(email: string): Promise<{ error: Error | null }> {
  if (!supabase) {
    return { error: new Error('Supabase אינו מוגדר') };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/` : undefined,
      },
    });

    if (error) return { error: new Error(error.message) };
    return { error: null };
  } catch (err: any) {
    return { error: err as Error };
  }
}

/**
 * Sign in with Email and Password
 */
export async function signInWithPassword(email: string, password: string): Promise<{ error: Error | null }> {
  if (!supabase) return { error: new Error('Supabase אינו מוגדר') };

  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: new Error(error.message) };
    return { error: null };
  } catch (err: any) {
    return { error: err as Error };
  }
}

/**
 * Sign up with Email and Password
 */
export async function signUpWithPassword(email: string, password: string): Promise<{ error: Error | null }> {
  if (!supabase) return { error: new Error('Supabase אינו מוגדר') };

  try {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: new Error(error.message) };
    return { error: null };
  } catch (err: any) {
    return { error: err as Error };
  }
}

/**
 * Sign out current session.
 */
export async function signOut(): Promise<void> {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Sign out error:', e);
    }
  }
  if (typeof window !== 'undefined') {
    localStorage.removeItem('kosherlens_guest_profile');
    localStorage.removeItem('kosherlens_cached_token');
  }
}

/**
 * Get the current Supabase session access token (or 'guest' if unauthenticated).
 */
export async function getAccessToken(): Promise<string> {
  if (!supabase) return 'guest';

  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || 'guest';
  } catch {
    return 'guest';
  }
}

export function isSupabaseConnected(): boolean {
  return isConfigured;
}
