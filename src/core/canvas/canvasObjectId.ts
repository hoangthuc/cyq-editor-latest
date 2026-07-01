/**
 * Sinh id duy nhất cho object theo type — giữ nguyên thuật toán `generateTypeId`
 * trong src/functions/function.js cũ để id tương thích khi load template cũ.
 */
export function generateTypeId(type = 'default'): string {
  return `${type}-${Math.random().toString(36).substring(2)}${Math.random()
    .toString(36)
    .substring(2)}`
}
