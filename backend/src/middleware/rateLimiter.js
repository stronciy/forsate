import rateLimit from 'express-rate-limit';

// Create a rate limiter factory
export const rateLimiter = (maxRequests = 100, windowMinutes = 15) => {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000, // Convert minutes to milliseconds
    max: maxRequests, // Limit each IP to maxRequests requests per windowMs
    message: {
      success: false,
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: windowMinutes
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    // Skip successful requests
    skipSuccessfulRequests: false,
    // Skip failed requests
    skipFailedRequests: false,
    // Custom key generator (uses IP by default)
    keyGenerator: (req) => {
      return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    },
    // Custom handler for when limit is exceeded
    handler: (req, res) => {
      const lang = req.body?.lang || req.query?.lang || 'en';
      
      res.status(429).json({
        success: false,
        error: lang === 'ar' 
          ? 'تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة لاحقاً'
          : 'Too many requests, please try again later',
        retryAfter: windowMinutes
      });
    }
  });
};

// Specific rate limiters for different endpoints
export const authRateLimiter = rateLimiter(10, 15); // 10 requests per 15 minutes for auth
export const generalRateLimiter = rateLimiter(100, 15); // 100 requests per 15 minutes for general API
export const strictRateLimiter = rateLimiter(3, 15); // 3 requests per 15 minutes for sensitive operations
