/** nloc.im 托管在 Spaceship：记录类型按 Spaceship 后台清单，共 12 种（含 PTR、无 SSHFP）。 */
export const RECORD_TYPES = ['A','AAAA','CNAME','MX','TXT','NS','SRV','CAA','PTR','HTTPS','SVCB','TLSA'] as const;
export type RecordType = (typeof RECORD_TYPES)[number];
export const TTL_CHOICES = [60, 300, 600, 1800, 3600, 7200, 14400, 43200, 86400];

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
export function validateRecord(type: string, value: string, ttl: number): string | null {
  if (!(RECORD_TYPES as readonly string[]).includes(type)) return '不支持的记录类型';
  if (!value || value.length > 1000) return '记录值不能为空或过长';
  if (!TTL_CHOICES.includes(ttl)) return 'TTL 不在可选范围';
  if (type === 'A' && !IPV4.test(value)) return 'A 记录需要 IPv4 地址';
  if (type === 'AAAA' && !/^[0-9a-fA-F:]+$/.test(value)) return 'AAAA 记录需要 IPv6 地址';
  if (type === 'MX' && !/^\d+\s+\S+$/.test(value) && !/^\S+$/.test(value)) return 'MX 记录格式不正确';
  return null;
}
