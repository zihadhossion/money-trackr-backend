export const appConfig = () => ({
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpiresIn: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900000', 10),
    refreshExpiresIn: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800000', 10),
    accessTokenName: process.env.ACCESS_TOKEN_NAME || 'access_token',
    refreshTokenName: process.env.REFRESH_TOKEN_NAME || 'refresh_token',
  },
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  },
  cookie: {
    secret: process.env.COOKIE_SECRET,
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
  },
});
