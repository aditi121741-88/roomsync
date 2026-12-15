export const ROUTES = {
  HOME: '/',
  EXPLORE: '/explore',
  FLATMATE_DISCOVERY: '/flatmates',
  ABOUT: '/about',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  PREFERENCES: '/preferences',
  MY_LISTINGS: '/my-listings',
  SAVED: '/saved',
  MATCHES: '/matches',
  RECOMMENDATIONS: '/recommendations',
  ASSISTANT: '/assistant',
  VERIFICATION: '/verification',
  ADMIN: '/admin',
} as const;

export type AppRoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export const PUBLIC_NAV_LINKS: ReadonlyArray<{ label: string; to: AppRoutePath }> = [
  { label: 'Explore', to: ROUTES.EXPLORE },
  { label: 'Flatmates', to: ROUTES.FLATMATE_DISCOVERY },
  { label: 'Assistant', to: ROUTES.ASSISTANT },
  { label: 'About', to: ROUTES.ABOUT },
  { label: 'Dashboard', to: ROUTES.DASHBOARD },
];
