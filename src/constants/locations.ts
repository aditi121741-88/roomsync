export const SUPPORTED_CITIES = [
  'Bengaluru',
  'Pune',
  'Hyderabad',
  'Mumbai',
  'Delhi NCR',
] as const;

export const SUPPORTED_LOCALITIES: Record<string, string[]> = {
  Bengaluru: ['Indiranagar', 'Koramangala', 'HSR Layout', 'Whitefield'],
  Pune: ['Kothrud', 'Baner', 'Viman Nagar', 'Koregaon Park'],
  Hyderabad: ['Gachibowli', 'Jubilee Hills', 'Madhapur', 'Kondapur'],
  Mumbai: ['Bandra West', 'Powai', 'Lower Parel', 'Andheri West'],
  'Delhi NCR': ['Hauz Khas', 'Cyber City', 'Sector 62 Noida', 'Saket'],
};
