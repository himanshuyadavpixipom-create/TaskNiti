/** "Demo Studio" and "demostudio" are the same company. Hindi names stay valid. */
export function companySlug(name: string) {
  return name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
}
