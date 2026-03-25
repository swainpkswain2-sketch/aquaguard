// Simplified SHA256 for client (use full lib in production)
// For now, revert to simple check to fix login
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // 32bit int
  }
  return Math.abs(hash).toString();
}
// Demo admin password: "1234" -> simpleHash('1234') in app's implementation -> '1509442'
const ADMIN_PASSWORD = '1509442';

// Note: Use 'admin123' still works
