import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import FacebookProvider from 'next-auth/providers/facebook';
import CredentialsProvider from 'next-auth/providers/credentials';
import { getApiUrl } from './api';

export const authOptions: NextAuthOptions = {
  debug: true, // Always enable debug for OAuth troubleshooting
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID!,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const apiUrl = getApiUrl();
          const response = await fetch(apiUrl + '/user/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          });

          const data = await response.json();

          if (data.success && data.data.user) {
            return {
              id: data.data.user.id,
              email: data.data.user.email,
              name: `${data.data.user.first_name} ${data.data.user.last_name}`,
              image: data.data.user.avatar_url,
              accessToken: data.data.token,
            };
          }
          return null;
        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log('NextAuth signIn callback called with:', {
        provider: account?.provider,
        user: { email: user.email, name: user.name },
        account: { provider: account?.provider, providerAccountId: account?.providerAccountId }
      });

      if (account?.provider === 'google' || account?.provider === 'facebook') {
        try {
          // Register or login user with social provider
          const apiUrl = getApiUrl();
          console.log('Making request to:', apiUrl + '/user/auth/social');

          const requestBody = {
            provider: account.provider,
            providerId: account.providerAccountId,
            email: user.email,
            name: user.name,
            image: user.image,
            accessToken: account.access_token,
          };

          console.log('Request body:', requestBody);

          const response = await fetch(apiUrl + '/user/auth/social', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
          });

          console.log('Response status:', response.status);
          const data = await response.json();
          console.log('Response data:', data);

          if (data.success) {
            // Store the backend token and user data for later use
            user.accessToken = data.data.token;
            user.id = data.data.user.id;
            user.needsProfileCompletion = data.data.needsProfileCompletion;
            user.isNewUser = data.data.isNewUser;
            user.profileComplete = data.data.user.profileComplete;
            console.log('Social auth successful, returning true');
            return true;
          }
          console.log('Social auth failed, backend returned:', data);
          return false;
        } catch (error) {
          console.error('Social auth error:', error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, account, trigger, session }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.id = user.id;
        token.needsProfileCompletion = user.needsProfileCompletion;
        token.isNewUser = user.isNewUser;
        token.profileComplete = user.profileComplete;
      }

      // Handle session updates (when update() is called)
      if (trigger === 'update' && session) {
        token.profileComplete = session.profileComplete;
        token.needsProfileCompletion = session.needsProfileCompletion;
      }

      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.accessToken = token.accessToken as string;
        session.user.id = token.id as string;
        session.needsProfileCompletion = token.needsProfileCompletion as boolean;
        session.isNewUser = token.isNewUser as boolean;
        session.profileComplete = token.profileComplete as boolean;

        // Debug logging for profile completion
        if (process.env.NODE_ENV === 'development') {
          console.log('NextAuth session callback:', {
            needsProfileCompletion: session.needsProfileCompletion,
            profileComplete: session.profileComplete,
            userId: session.user.id
          });
        }
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/en/auth/error',
  },
  session: {
    strategy: 'jwt',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
