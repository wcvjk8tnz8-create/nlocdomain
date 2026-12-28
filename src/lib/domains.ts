export const ROOT_SUFFIX = 'nloc.im';
/** 单字符前缀禁止注册；只允许小写字母/数字/连字符，且不以连字符开头结尾。 */
export function labelOk(label: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label) && label.length >= 2;
}
export function fqdnOf(label: string): string {
  return label.toLowerCase() + '.' + ROOT_SUFFIX;
}
export function suffixOf(fqdn: string): boolean {
  const f = String(fqdn || '').toLowerCase().replace(/\.$/, '');
  return f.endsWith('.' + ROOT_SUFFIX) && labelOk(f.slice(0, -(ROOT_SUFFIX.length + 1)));
}
