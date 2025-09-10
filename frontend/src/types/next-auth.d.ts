import NextAuth from 'next-auth';

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    needsProfileCompletion?: boolean;
    isNewUser?: boolean;
    profileComplete?: boolean;
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    id: string;
    accessToken?: string;
    needsProfileCompletion?: boolean;
    isNewUser?: boolean;
    profileComplete?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    id?: string;
    needsProfileCompletion?: boolean;
    isNewUser?: boolean;
    profileComplete?: boolean;
  }
}
