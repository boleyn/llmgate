import bcrypt from 'bcryptjs';

export const hashPassword = async (password: string): Promise<string> => bcrypt.hash(password, 12);

export const verifyPassword = async (password: string, passwordHash: string): Promise<boolean> => {
  if (passwordHash.startsWith('dev:')) {
    return password === passwordHash.slice(4);
  }
  if (passwordHash.startsWith('feishu:')) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
};
