export function hashUuidToInt(uuid: string): bigint {
  const hex = uuid.replace(/-/g, '').substring(0, 15);
  const value = BigInt('0x' + hex);
  return value & BigInt('0x7FFFFFFFFFFFFFFF');
}
