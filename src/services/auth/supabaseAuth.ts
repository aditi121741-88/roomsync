import { ENV_CONFIG, isSupabaseConfigured } from '@/constants/env';
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth.schema';
import type { AuthTokenProvider } from '@/types/api';
import type { UserProfile } from '@/types/domain';

export interface AuthSession {
  accessToken: string;
  user: UserProfile;
}

export interface AuthActionResult {
  ok: boolean;
  validatedOnly: boolean;
  message: string;
  session?: AuthSession;
}

export interface SupabaseConfigurationState {
  configured: boolean;
  supabaseUrlPresent: boolean;
  publishableKeyPresent: boolean;
  phaseNotice: string;
}

class SupabaseAuthBoundary implements AuthTokenProvider {
  // Phase 1 never creates or stores fabricated user sessions or tokens.
  private readonly currentSession: AuthSession | null = null;

  public getConfigurationState(): SupabaseConfigurationState {
    const supabaseUrlPresent = Boolean(ENV_CONFIG.supabaseUrl);
    const publishableKeyPresent = Boolean(ENV_CONFIG.supabasePublishableKey);
    const configured = isSupabaseConfigured();

    return {
      configured,
      supabaseUrlPresent,
      publishableKeyPresent,
      phaseNotice: configured
        ? 'Phase 1 Auth Placeholder: Supabase environment variables are present, but sign-in and account creation remain disabled until Phase 2.'
        : 'Phase 1 Auth Placeholder: Forms validate inputs locally only. Phase 1 does not authenticate users, create accounts, or issue sessions.',
    };
  }

  public async getAccessToken(): Promise<string | null> {
    return this.currentSession?.accessToken ?? null;
  }

  public getSession(): AuthSession | null {
    return this.currentSession;
  }

  public async signInWithPassword(values: LoginFormValues): Promise<AuthActionResult> {
    void values;
    return {
      ok: false,
      validatedOnly: true,
      message:
        'Phase 1 Preview Only: Input format is valid, but sign-in is disabled. Phase 1 does not authenticate users or issue sessions; Supabase Auth connects in Phase 2.',
    };
  }

  public async signUp(values: RegisterFormValues): Promise<AuthActionResult> {
    void values;
    return {
      ok: false,
      validatedOnly: true,
      message:
        'Phase 1 Preview Only: Inputs passed client-side validation, but no account was created and no verification email was sent. Live registration via Supabase Auth connects in Phase 2.',
    };
  }

  public async signOut(): Promise<void> {
    // No-op in Phase 1 since no session is issued.
  }
}

export const supabaseAuthService = new SupabaseAuthBoundary();
