import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { ENV_CONFIG, isSupabaseConfigured } from '@/constants/env';
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth.schema';
import { getSupabaseClient } from '@/services/auth/supabaseClient';
import type { AuthTokenProvider } from '@/types/api';

export interface AuthActionResult {
  ok: boolean;
  emailConfirmationPending: boolean;
  message: string;
  session: Session | null;
  user: User | null;
}

export interface SupabaseConfigurationState {
  configured: boolean;
  supabaseUrlPresent: boolean;
  publishableKeyPresent: boolean;
  notice: string;
}

export type AuthStateChangeHandler = (
  event: AuthChangeEvent,
  session: Session | null,
) => void;

class SupabaseAuthService implements AuthTokenProvider {
  public getConfigurationState(): SupabaseConfigurationState {
    const supabaseUrlPresent = Boolean(ENV_CONFIG.supabaseUrl);
    const publishableKeyPresent = Boolean(ENV_CONFIG.supabasePublishableKey);
    const configured = isSupabaseConfigured();

    return {
      configured,
      supabaseUrlPresent,
      publishableKeyPresent,
      notice: configured
        ? 'Supabase Auth is configured for live authentication.'
        : 'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are missing. Configure them in .env.local to enable sign-in and registration.',
    };
  }

  public async getSession(): Promise<Session | null> {
    const client = getSupabaseClient();
    if (!client) {
      return null;
    }

    const { data, error } = await client.auth.getSession();
    if (error) {
      return null;
    }
    return data.session ?? null;
  }

  public async getAccessToken(): Promise<string | null> {
    const session = await this.getSession();
    return session?.access_token ?? null;
  }

  public onAuthStateChange(handler: AuthStateChangeHandler): () => void {
    const client = getSupabaseClient();
    if (!client) {
      return () => {};
    }

    const { data } = client.auth.onAuthStateChange((event, session) => {
      handler(event, session);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }

  public async signInWithPassword(values: LoginFormValues): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        emailConfirmationPending: false,
        message: this.getConfigurationState().notice,
        session: null,
        user: null,
      };
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      });

      if (error) {
        return {
          ok: false,
          emailConfirmationPending:
            error.message.toLowerCase().includes('email not confirmed'),
          message: error.message,
          session: null,
          user: null,
        };
      }

      return {
        ok: Boolean(data.session),
        emailConfirmationPending: false,
        message: data.session
          ? 'Signed in successfully.'
          : 'Sign-in did not return an active session.',
        session: data.session ?? null,
        user: data.user ?? null,
      };
    } catch (error) {
      return {
        ok: false,
        emailConfirmationPending: false,
        message:
          error instanceof Error && error.message.trim()
            ? error.message
            : 'Unable to sign in with Supabase Auth.',
        session: null,
        user: null,
      };
    }
  }

  public async signUp(values: RegisterFormValues): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        emailConfirmationPending: false,
        message: this.getConfigurationState().notice,
        session: null,
        user: null,
      };
    }

    try {
      // Never pass privileged roles (e.g., admin/moderator) from frontend signup metadata.
      // Profiles and default role assignments are handled by server/database triggers.
      const { data, error } = await client.auth.signUp({
        email: values.email.trim(),
        password: values.password,
        options: {
          data: {
            full_name: values.fullName.trim(),
          },
        },
      });

      if (error) {
        return {
          ok: false,
          emailConfirmationPending: false,
          message: error.message,
          session: null,
          user: null,
        };
      }

      if (data.session) {
        return {
          ok: true,
          emailConfirmationPending: false,
          message: 'Account created and signed in.',
          session: data.session,
          user: data.user ?? null,
        };
      }

      return {
        ok: true,
        emailConfirmationPending: true,
        message:
          'Account created. Check your email inbox for the confirmation link before signing in.',
        session: null,
        user: data.user ?? null,
      };
    } catch (error) {
      return {
        ok: false,
        emailConfirmationPending: false,
        message:
          error instanceof Error && error.message.trim()
            ? error.message
            : 'Unable to create account with Supabase Auth.',
        session: null,
        user: null,
      };
    }
  }

  public async signOut(): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    const { error } = await client.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  }
}

export const supabaseAuthService = new SupabaseAuthService();
