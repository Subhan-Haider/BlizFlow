import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { prompt, contentType, pageName, businessName } = await request.json();

        if (!prompt) {
            return NextResponse.json(
                { error: 'Prompt is required' },
                { status: 400 }
            );
        }

        // Try to use Gemini AI first (if available)
        try {
            const geminiResponse = await generateWithGemini(prompt);
            if (geminiResponse) {
                return NextResponse.json({ content: geminiResponse, source: 'gemini' });
            }
        } catch (error) {
            console.log('Gemini AI unavailable:', error instanceof Error ? error.message : error);
        }

        // Fallback to OpenAI (if configured)
        try {
            const openaiResponse = await generateWithOpenAI(prompt);
            if (openaiResponse) {
                return NextResponse.json({ content: openaiResponse, source: 'openai' });
            }
        } catch (error) {
            console.log('OpenAI unavailable:', error instanceof Error ? error.message : error);
        }

        // Try OpenRouter as another fallback
        try {
            const openRouterResponse = await generateWithOpenRouter(prompt);
            if (openRouterResponse) {
                return NextResponse.json({ content: openRouterResponse, source: 'openrouter' });
            }
        } catch (error) {
            console.log('OpenRouter unavailable:', error instanceof Error ? error.message : error);
        }

        // Final fallback: Enhanced template generation
        const enhancedContent = generateEnhancedTemplate(contentType, pageName, businessName);
        return NextResponse.json({
            content: enhancedContent,
            source: 'template',
            note: 'AI services are not configured. Using template fallback. Configure API keys for better results.'
        });

    } catch (error: any) {
        console.error('AI generation error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate content' },
            { status: 500 }
        );
    }
}

async function generateWithGemini(prompt: string): Promise<string | null> {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) return null;

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 1024,
                    }
                })
            }
        );

        if (!response.ok) return null;

        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
    } catch (error) {
        console.error('Gemini error:', error);
        return null;
    }
}

async function generateWithOpenAI(prompt: string): Promise<string | null> {
    const apiKey = process.env.OPENAI_API_KEY || process.env.OPENAI_KEY;
    if (!apiKey) return null;

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 1024
            })
        });

        if (!response.ok) return null;

        const data = await response.json();
        return data.choices?.[0]?.message?.content || null;
    } catch (error) {
        console.error('OpenAI error:', error);
        return null;
    }
}

async function generateWithOpenRouter(prompt: string): Promise<string | null> {
    const apiKey =
        process.env.OPENROUTER_API_KEY ||
        process.env.NEXT_PUBLIC_OPENROUTER_API_KEY ||
        process.env.OPENROUTER_KEY ||
        process.env.OPENROUTER_SK_KEY;

    if (!apiKey || apiKey === '••••••••') return null;

    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online',
                'X-Title': 'BlizFlow',
            },
            body: JSON.stringify({
                model: 'openai/gpt-3.5-turbo',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 1024
            })
        });

        if (!response.ok) return null;

        const data = await response.json();
        return data.choices?.[0]?.message?.content || null;
    } catch (error) {
        console.error('OpenRouter error:', error);
        return null;
    }
}

function generateEnhancedTemplate(
    contentType: string,
    pageName: string,
    businessName?: string
): string {
    const name = businessName || pageName;
    const date = new Date().toLocaleDateString();

    const templates: Record<string, string> = {
        description: `Welcome to ${pageName}! We're dedicated to bringing you the finest selection of products that combine quality, style, and value. Our carefully curated collection is designed to meet your needs and exceed your expectations. Browse our offerings and discover why customers trust ${name} for their shopping needs.`,

        shipping: `**Shipping Policy for ${name}**\n\nWe're committed to getting your order to you quickly and safely.\n\n**Processing Time:** All orders are processed within 1-2 business days (excluding weekends and holidays).\n\n**Shipping Options:**\n- Standard Shipping (5-7 business days): $5.99\n- Express Shipping (2-3 business days): $12.99\n- Priority Overnight (1 business day): $24.99\n\n**Free Shipping:** Enjoy free standard shipping on all orders over $50!\n\n**International Shipping:** We ship worldwide. International rates and delivery times vary by destination.\n\n**Order Tracking:** You'll receive a tracking number via email as soon as your order ships.\n\nQuestions about shipping? Contact our support team anytime!`,

        returns: `**Returns & Exchanges Policy**\n\nYour satisfaction is our priority at ${name}.\n\n**30-Day Return Window:** We accept returns within 30 days of delivery for a full refund.\n\n**Return Requirements:**\n- Items must be unused and in original condition\n- Original packaging and tags must be intact\n- Proof of purchase required\n\n**How to Return:**\n1. Contact our customer service team\n2. Receive your return authorization and prepaid shipping label\n3. Pack your item securely\n4. Drop off at any authorized shipping location\n5. Receive your refund within 5-7 business days after we receive your return\n\n**Exchanges:** We're happy to exchange items for different sizes, colors, or styles.\n\n**Non-Returnable Items:** Final sale items, personalized products, and hygiene products cannot be returned.\n\nNeed help? Our team is here for you!`,

        privacy: `**Privacy Policy**\n\nLast Updated: ${date}\n\nAt ${name}, we take your privacy seriously and are committed to protecting your personal information.\n\n**Information We Collect:**\n- Contact information (name, email, phone number)\n- Shipping and billing addresses\n- Payment information (processed securely through encrypted channels)\n- Browsing behavior and preferences\n\n**How We Use Your Information:**\n- Process and fulfill your orders\n- Send order confirmations and shipping updates\n- Improve our products and services\n- Send promotional communications (only with your consent)\n- Prevent fraud and enhance security\n\n**Data Protection:**\n- All sensitive data is encrypted using industry-standard SSL technology\n- Payment information is never stored on our servers\n- We never sell or rent your personal information to third parties\n- Regular security audits ensure your data stays safe\n\n**Your Rights:**\n- Access your personal data at any time\n- Request corrections to your information\n- Request deletion of your data\n- Opt-out of marketing communications\n- Export your data in a portable format\n\n**Cookies:** We use cookies to enhance your browsing experience. You can control cookie settings in your browser.\n\n**Contact Us:** For privacy-related questions, email us at privacy@${name.toLowerCase().replace(/\s+/g, '')}.com\n\nBy using our service, you agree to this privacy policy.`,

        terms: `**Terms of Service**\n\nLast Updated: ${date}\n\nWelcome to ${name}. By accessing and using our service, you agree to be bound by these terms.\n\n**1. Acceptance of Terms**\nBy using ${pageName}, you accept these terms in full. If you disagree with any part of these terms, you must not use our service.\n\n**2. Use of Service**\n- You must be at least 18 years old to make purchases\n- You agree to provide accurate and complete information\n- You are responsible for maintaining the security of your account\n- You agree to use the service only for lawful purposes\n\n**3. Products and Pricing**\n- We strive to display accurate product information and pricing\n- Prices are subject to change without notice\n- Products are subject to availability\n- We reserve the right to limit quantities\n\n**4. Orders and Payment**\n- All orders are subject to acceptance and availability\n- Payment must be received before order processing\n- We accept major credit cards and other payment methods as displayed\n\n**5. Intellectual Property**\n- All content, trademarks, and logos are owned by ${name}\n- You may not reproduce, distribute, or create derivative works without permission\n\n**6. Limitation of Liability**\n- We are not liable for any indirect, incidental, or consequential damages\n- Our liability is limited to the amount you paid for the product\n\n**7. Modifications**\n- We reserve the right to modify these terms at any time\n- Continued use of the service constitutes acceptance of modified terms\n\n**8. Governing Law**\n- These terms are governed by applicable local and national laws\n\n**9. Contact Information**\nFor questions about these terms, please contact our customer service team.\n\nThank you for choosing ${name}!`
    };

    return templates[contentType] || templates.description;
}
