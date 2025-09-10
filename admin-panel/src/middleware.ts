import { NextRequest, NextResponse } from 'next/server';

export async function middleware(request: NextRequest) {
  // Handle static file proxying for uploads
  if (request.nextUrl.pathname.startsWith('/uploads/')) {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'https://forsate.com/api/v1';
    const url = `${backendUrl}${request.nextUrl.pathname}${request.nextUrl.search}`;

    console.log(`[Middleware] Proxying static file ${request.method} ${url}`);

    try {
      const response = await fetch(url, {
        method: request.method,
        headers: {
          'Accept': request.headers.get('accept') || '*/*',
          'User-Agent': request.headers.get('user-agent') || 'NextJS-Middleware',
          'Cache-Control': 'no-cache',
        },
      });

      if (!response.ok) {
        console.error(`[Middleware] Backend returned ${response.status} for ${url}`);
        return new NextResponse('File not found', { status: response.status });
      }

      const responseBody = await response.arrayBuffer();

      const nextResponse = new NextResponse(responseBody, {
        status: response.status,
        statusText: response.statusText,
      });

      // Copy essential headers only
      const contentType = response.headers.get('content-type');
      const lastModified = response.headers.get('last-modified');
      const etag = response.headers.get('etag');

      if (contentType) nextResponse.headers.set('Content-Type', contentType);
      if (lastModified) nextResponse.headers.set('Last-Modified', lastModified);
      if (etag) nextResponse.headers.set('ETag', etag);

      // Set correct content length for the actual response body
      nextResponse.headers.set('Content-Length', responseBody.byteLength.toString());

      // Set cache headers
      nextResponse.headers.set('Cache-Control', 'public, max-age=31536000');

      // Add CORS headers for images
      nextResponse.headers.set('Access-Control-Allow-Origin', '*');
      nextResponse.headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      nextResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

      return nextResponse;
    } catch (error) {
      console.error('[Middleware] Static file proxy error:', error);
      return new NextResponse('File not found', { status: 404 });
    }
  }

  // Handle CORS for API routes
  if (request.nextUrl.pathname.startsWith('/api/v1/')) {
    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, {
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control',
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // For other requests, proxy to backend
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'https://forsate.com/api/v1';
    const path = request.nextUrl.pathname.replace('/api/v1/', '');
    const searchParams = request.nextUrl.searchParams.toString();
    const url = `${backendUrl}/${path}${searchParams ? `?${searchParams}` : ''}`;

    console.log(`[Middleware] Proxying ${request.method} ${url}`);

    // Create headers for the backend request
    const headers = new Headers();
    
    // Copy important headers
    const headersToProxy = [
      'authorization',
      'content-type',
      'accept',
      'user-agent',
      'x-requested-with',
    ];

    headersToProxy.forEach(headerName => {
      const value = request.headers.get(headerName);
      if (value) {
        headers.set(headerName, value);
      }
    });

    // Create the request to backend
    const requestInit: RequestInit = {
      method: request.method,
      headers,
    };

    // Add body for POST, PUT, PATCH requests
    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      try {
        const body = await request.text();
        if (body) {
          requestInit.body = body;
        }
      } catch (error) {
        console.error('[Middleware] Error reading request body:', error);
      }
    }

    // Make request to backend and return response with CORS headers
    return fetch(url, requestInit)
      .then(async (response) => {
        const responseBody = await response.text();

        // Handle 204 No Content responses - they shouldn't have a body
        const nextResponse = response.status === 204
          ? new NextResponse(null, {
              status: response.status,
              statusText: response.statusText,
            })
          : new NextResponse(responseBody, {
              status: response.status,
              statusText: response.statusText,
            });

        // Copy response headers
        response.headers.forEach((value, key) => {
          if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
            nextResponse.headers.set(key, value);
          }
        });

        // Add CORS headers
        nextResponse.headers.set('Access-Control-Allow-Origin', '*');
        nextResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
        nextResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control');
        nextResponse.headers.set('Access-Control-Allow-Credentials', 'true');

        return nextResponse;
      })
      .catch((error) => {
        console.error('[Middleware] Proxy error:', error);
        const errorResponse = NextResponse.json(
          { 
            success: false, 
            error: 'Proxy error',
            message: error.message 
          },
          { status: 500 }
        );

        // Add CORS headers to error response
        errorResponse.headers.set('Access-Control-Allow-Origin', '*');
        errorResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
        errorResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control');
        errorResponse.headers.set('Access-Control-Allow-Credentials', 'true');

        return errorResponse;
      });
  }

  // For non-API routes, continue normally
  return NextResponse.next();
}

export const config = {
  matcher: ['/api/v1/:path*', '/uploads/:path*'],
};
