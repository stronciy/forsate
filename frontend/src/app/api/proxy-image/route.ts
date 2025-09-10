import { NextRequest, NextResponse } from 'next/server';
import { getBaseUrl } from '@/lib/api';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
  }

  try {
    // Construct the full URL if it's a relative path
    const apiBaseUrl = getBaseUrl();
    // Ensure the imageUrl starts with /images/ for proper static file serving
    const normalizedImageUrl = imageUrl.startsWith('/images/') ? imageUrl : `/images${imageUrl}`;
    const fullImageUrl = `${apiBaseUrl}${normalizedImageUrl}`;
    
    console.log('Proxy fetching image from:', fullImageUrl);
    
    // Fetch the image from the backend
    const response = await fetch(fullImageUrl, {
      headers: {
        'User-Agent': 'NextJS-Image-Proxy',
      },
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/webp';

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000', // 1 year
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('Proxy image error:', error);
    return NextResponse.json({ error: 'Failed to fetch image' }, { status: 500 });
  }
}
