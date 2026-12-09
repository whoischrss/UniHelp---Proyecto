import { ValidateIf } from 'class-validator';

/**
 * Campo que se puede omitir, pero que NO acepta `null`.
 * (`@IsOptional()` deja pasar `null`, que luego revienta en la BD con un 500.)
 */
export const OmitOrValid = () => ValidateIf((_obj, value) => value !== undefined);
