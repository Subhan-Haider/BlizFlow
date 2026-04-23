# Google AdSense Integration Guide

## 🚀 Quick Setup

### 1. Add AdSense Code to HTML Head

Add this code between the `<head></head>` tags in your main layout (`src/app/layout.tsx`):

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5940823355150687"
     crossorigin="anonymous"></script>
```

### 2. Place Ad Units

Add ad units where you want ads to appear. Here's the 728x90 banner ad code:

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5940823355150687"
     crossorigin="anonymous"></script>
<!-- bbbb -->
<ins class="adsbygoogle"
     style="display:inline-block;width:728px;height:90px"
     data-ad-client="ca-pub-5940823355150687"
     data-ad-slot="3219395906"></ins>
<script>
     (adsbygoogle = window.adsbygoogle || []).push({});
</script>
```

## 📍 Recommended Ad Placements

### Dashboard Page
- Place above the analytics cards
- Place in sidebar for vertical ads

### Invoice/List Pages
- Above the table headers
- Below the action buttons

### Landing Pages
- Above the fold (hero section)
- Below features section
- Before footer

## ⚙️ Implementation in Next.js

### Option 1: Global Layout (Recommended)

Add to `src/app/layout.tsx`:

```tsx
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5940823355150687"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
```

### Option 2: Component-Based

Create `src/components/AdSense.tsx`:

```tsx
'use client';

import { useEffect } from 'react';

interface AdSenseProps {
  slot: string;
  style?: React.CSSProperties;
  format?: string;
}

export default function AdSense({ slot, style, format }: AdSenseProps) {
  useEffect(() => {
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={style || { display: 'block' }}
      data-ad-client="ca-pub-5940823355150687"
      data-ad-slot={slot}
      data-ad-format={format}
    />
  );
}
```

Then use it in pages:

```tsx
import AdSense from '@/components/AdSense';

export default function Dashboard() {
  return (
    <div>
      <AdSense slot="3219395906" style={{ width: '728px', height: '90px' }} />
      {/* Your content */}
    </div>
  );
}
```

## 🐛 Troubleshooting

### Ads Not Showing
1. **Wait 24-48 hours** after adding code
2. **Check AdSense approval** status
3. **Verify ad units** are approved
4. **Check browser console** for errors

### Common Issues
- **Invalid ad client**: Verify your publisher ID
- **Ad unit not found**: Check ad slot ID
- **Policy violations**: Review AdSense policies

## 📊 AdSense Best Practices

### Content Guidelines
- ✅ High-quality, original content
- ✅ Clear navigation and structure
- ✅ Mobile-responsive design
- ❌ No excessive ads per page
- ❌ No misleading content

### Technical Requirements
- ✅ Valid HTML/CSS
- ✅ Fast loading times
- ✅ HTTPS enabled
- ✅ No ad blockers interfering

### Performance Tips
- Load AdSense script in `<head>` for faster ad loading
- Use responsive ad units for mobile
- Avoid placing ads near interactive elements
- Monitor ad performance in AdSense dashboard

## 🔧 Advanced Configuration

### Custom Ad Targeting
```html
<ins class="adsbygoogle"
     data-ad-client="ca-pub-5940823355150687"
     data-ad-slot="3219395906"
     data-ad-format="auto"
     data-full-width-responsive="true">
</ins>
```

### Multiple Ad Sizes
```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
<ins class="adsbygoogle"
     style="display:block"
     data-ad-client="ca-pub-5940823355150687"
     data-ad-slot="3219395906"
     data-ad-format="autorelaxed">
</ins>
<script>
     (adsbygoogle = window.adsbygoogle || []).push({});
</script>
```

## 📞 Support

- **AdSense Help Center**: https://support.google.com/adsense
- **Publisher ID**: `ca-pub-5940823355150687`
- **Ad Unit ID**: `3219395906`

---

**Note**: Always test ads in incognito mode to avoid seeing your own ads during testing.</contents>
</xai:function_call">Create AdSense integration guide
