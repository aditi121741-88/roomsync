import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/primitives';
import { ROUTES } from '@/constants/routes';
import { registerSchema, type RegisterFormValues, useAuth } from '@/features/auth';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, configuration } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    email: string;
    fullName: string;
    message: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setAuthError(null);
    const result = await signUp(values);
    if (!result.ok) {
      setAuthError(result.message);
      return;
    }

    if (result.session && !result.emailConfirmationPending) {
      navigate(ROUTES.DASHBOARD, { replace: true });
      return;
    }

    setPendingConfirmation({
      email: values.email.trim(),
      fullName: values.fullName.trim(),
      message: result.message,
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {pendingConfirmation ? (
            <div className="py-2">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
                <MailCheck className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Confirm your email address
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {pendingConfirmation.message}
              </p>

              <dl className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Full name</dt>
                  <dd className="font-medium text-slate-900">{pendingConfirmation.fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-900">{pendingConfirmation.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="inline-flex items-center gap-1.5 font-medium text-teal-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Awaiting email verification
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="primary">
                  <Link to={ROUTES.LOGIN}>Go to Sign in</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingConfirmation(null)}
                >
                  Use another email
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Create your RoomSync account
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Register with Supabase Auth to access your workspace, saved homes, and profile.
                </p>
              </div>

              {!configuration.configured ? (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <p>{configuration.notice}</p>
                </div>
              ) : null}

              {authError ? (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <p>{authError}</p>
                </div>
              ) : null}

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Full name</Label>
                  <Input
                    id="reg-name"
                    placeholder="e.g. Aarav Sharma"
                    aria-invalid={Boolean(errors.fullName)}
                    {...register('fullName')}
                  />
                  {errors.fullName ? (
                    <p className="text-xs text-red-600">{errors.fullName.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-email">Email address</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@university.edu"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                  {errors.email ? (
                    <p className="text-xs text-red-600">{errors.email.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="8+ chars, 1 uppercase, 1 number"
                      className="pr-10"
                      aria-invalid={Boolean(errors.password)}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="text-xs text-red-600">{errors.password.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-confirm">Confirm password</Label>
                  <div className="relative">
                    <Input
                      id="reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      className="pr-10"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      {...register('confirmPassword')}
                    />
                    <button
                      type="button"
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword ? (
                    <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-start gap-2.5">
                    <Controller
                      control={control}
                      name="acceptTerms"
                      render={({ field }) => (
                        <Checkbox
                          id="reg-terms"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                        />
                      )}
                    />
                    <Label
                      htmlFor="reg-terms"
                      className="text-xs font-normal leading-relaxed text-slate-600"
                    >
                      I agree to the RoomSync terms of use and acknowledge that account permissions
                      are managed on the server.
                    </Label>
                  </div>
                  {errors.acceptTerms ? (
                    <p className="text-xs text-red-600">{errors.acceptTerms.message}</p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={isSubmitting || !configuration.configured}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    'Create account'
                  )}
                </Button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                Already have an account?{' '}
                <Link to={ROUTES.LOGIN} className="font-medium text-blue-800 hover:underline">
                  Sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
