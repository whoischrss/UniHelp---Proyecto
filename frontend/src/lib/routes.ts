import type { Role } from '../api/types';

export const homeFor = (role: Role) => (role === 'ADMIN' ? '/panel' : '/reportes');
