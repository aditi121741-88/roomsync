import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/primitives';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ROUTES } from '@/constants/routes';
import { registerSchema, type RegisterFormValues } from '@/schemas/auth.schema';
import { supabaseAuthService } from '@/services/auth/supabaseAuth';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationPreview, setValidationPreview] = useState<{
    email: string;
    fullName: string;
    role: string;
    message: string;
  } | null>(null);

  const authConfig = supabaseAuthService.getConfigurationState();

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
      role: 'seeker',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    const result = await supabaseAuthService.signUp(values);
    setValidationPreview({
      email: values.email,
      fullName: values.fullName,
      role: values.role === 'seeker' ? 'Room / Flatmate Seeker' : 'Property Owner / Host',
      message: result.message,
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {validationPreview ? (
            <div className="py-2">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
                <Info className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Form Validated — Account Not Created
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {validationPreview.message}
              </p>

              <dl className="mt-6 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Full name</dt>
                  <dd className="font-medium text-slate-900">{validationPreview.fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-900">{validationPreview.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Selected role</dt>
                  <dd className="font-medium text-slate-900">{validationPreview.role}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Authentication state</dt>
                  <dd className="font-medium text-amber-800">Not authenticated (Phase 1)</dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setValidationPreview(null)}
                >
                  Edit form inputs
                </Button>
                <Button asChild variant="outline">
                  <Link to={ROUTES.EXPLORE}>Browse Listings</Link>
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
                  Preview the registration validation schema prepared for Phase 2 Supabase Auth.
                </p>
              </div>

              <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-800" />
                <p>{authConfig.phaseNotice}</p>
              </div>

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
                  <Label>I am joining as</Label>
                  <Controller
                    control={control}
                    name="role"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger aria-label="Account role">
                          <SelectValue placeholder="Select account role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="seeker">Room / Flatmate Seeker</SelectItem>
                          <SelectItem value="owner">Property Owner / Host</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.role ? (
                    <p className="text-xs text-red-600">{errors.role.message}</p>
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
                      I understand Phase 1 validates this form locally without creating an account
                      or signing me in.
                    </Label>
                  </div>
                  {errors.acceptTerms ? (
                    <p className="text-xs text-red-600">{errors.acceptTerms.message}</p>
                  ) : null}
                </div>

                <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Validating form...
                    </>
                  ) : (
                    'Validate registration form'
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
