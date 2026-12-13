export function storeProductImages(imageUrl?: string | null, imageUrls?: readonly string[] | null): string[] {
  const urls = [...(Array.isArray(imageUrls) ? imageUrls : []), imageUrl];
  return [...new Set(urls.filter((url): url is string => {
    if (typeof url !== 'string' || !url.trim()) return false;
    // Older sample products all used the same watch photo.
    return !url.startsWith('https://images.unsplash.com/photo-1523275335684-37898b6baf30?') &&
      url !== 'https://images.unsplash.com/photo-1523275335684-37898b6baf30';
  }))];
}
