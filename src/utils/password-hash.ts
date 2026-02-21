import bcrypt from 'bcryptjs';

/**
 * Hash a password for storage in database
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate password hash for test users
 * Usage: node -e "require('./src/utils/password-hash').hashPassword('password').then(console.log)"
 */
if (require.main === module) {
  const password = process.argv[2] || 'password';
  hashPassword(password).then(hash => {
    console.log(`Password: ${password}`);
    console.log(`Hash: ${hash}`);
    console.log(`\nSQL: UPDATE users SET password_hash = '${hash}' WHERE email = 'user@example.com';`);
  });
}
