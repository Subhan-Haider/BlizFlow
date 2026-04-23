'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Copy, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type ContentType = 'description' | 'shipping' | 'returns' | 'privacy' | 'terms';

interface ProductPageAIAssistantProps {
    pageName: string;
    businessName?: string;
    onContentGenerated: (type: ContentType, content: string) => void;
}

export default function ProductPageAIAssistant({
    pageName,
    businessName,
    onContentGenerated
}: ProductPageAIAssistantProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [contentType, setContentType] = useState<ContentType>('description');
    const [generatedContent, setGeneratedContent] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [customPrompt, setCustomPrompt] = useState('');

    const contentTemplates = {
        description: {
            label: 'Page Description',
            placeholder: 'A brief description of your product page...',
            templates: [
                `Welcome to ${pageName}! Discover our curated collection of premium products designed with you in mind. Browse through our selection and find exactly what you're looking for.`,
                `${pageName} - Your destination for quality products. We offer a carefully selected range of items that combine style, functionality, and value. Shop with confidence and enjoy our exceptional customer service.`,
                `Explore ${pageName} and experience shopping made simple. Our collection features hand-picked products that meet the highest standards of quality and design.`
            ]
        },
        shipping: {
            label: 'Shipping Policy',
            placeholder: 'Your shipping policy details...',
            templates: [
                `**Shipping Policy**\n\nWe offer fast and reliable shipping on all orders.\n\n**Processing Time:** Orders are processed within 1-2 business days.\n\n**Shipping Methods:**\n- Standard Shipping (5-7 business days): $5.99\n- Express Shipping (2-3 business days): $12.99\n- Overnight Shipping (1 business day): $24.99\n\n**Free Shipping:** Available on orders over $50.\n\n**International Shipping:** We ship to select countries. Rates and delivery times vary by destination.\n\n**Tracking:** You'll receive a tracking number via email once your order ships.`,
                `**Shipping Information**\n\nAll orders from ${businessName || pageName} are shipped with care.\n\n- Orders placed before 2 PM EST ship the same day\n- Free standard shipping on orders $75+\n- Expedited shipping available at checkout\n- International shipping available to most countries\n- All packages are fully insured and tracked\n\nFor questions about shipping, please contact our customer service team.`
            ]
        },
        returns: {
            label: 'Returns & Exchanges',
            placeholder: 'Your returns policy...',
            templates: [
                `**Returns & Exchanges Policy**\n\n**30-Day Return Window:** We accept returns within 30 days of delivery.\n\n**Eligibility:**\n- Items must be unused and in original packaging\n- Tags and labels must be attached\n- Proof of purchase required\n\n**Return Process:**\n1. Contact our customer service team\n2. Receive return authorization and shipping label\n3. Pack item securely and ship back\n4. Refund processed within 5-7 business days\n\n**Exchanges:** We're happy to exchange items for different sizes or colors.\n\n**Non-Returnable Items:** Sale items, personalized products, and opened hygiene products cannot be returned.`,
                `**Easy Returns**\n\nWe want you to love your purchase! If you're not completely satisfied:\n\n- Return within 30 days for a full refund\n- Free return shipping on defective items\n- Exchange for store credit anytime\n- No restocking fees\n\nSimply contact us to initiate a return. We'll make it hassle-free!`
            ]
        },
        privacy: {
            label: 'Privacy Policy',
            placeholder: 'Your privacy policy...',
            templates: [
                `**Privacy Policy**\n\nLast updated: ${new Date().toLocaleDateString()}\n\n**Information We Collect:**\n- Name, email address, and shipping information\n- Payment information (processed securely)\n- Browsing behavior and preferences\n\n**How We Use Your Information:**\n- Process and fulfill your orders\n- Send order confirmations and updates\n- Improve our products and services\n- Send promotional emails (with your consent)\n\n**Data Protection:**\n- We use industry-standard encryption\n- Your payment information is never stored on our servers\n- We never sell your personal information\n\n**Your Rights:**\n- Access your personal data\n- Request data deletion\n- Opt-out of marketing communications\n\nFor privacy concerns, contact us at privacy@${businessName?.toLowerCase().replace(/\s+/g, '') || 'example'}.com`,
                `**Your Privacy Matters**\n\nAt ${businessName || pageName}, we respect your privacy and protect your personal information.\n\n**We Collect:** Only essential information needed to process your orders and improve your shopping experience.\n\n**We Protect:** All data is encrypted and securely stored. We never share or sell your information to third parties.\n\n**You Control:** Update your preferences, access your data, or request deletion at any time.\n\nQuestions? Contact our privacy team anytime.`
            ]
        },
        terms: {
            label: 'Terms of Service',
            placeholder: 'Your terms of service...',
            templates: [
                `**Terms of Service**\n\nLast updated: ${new Date().toLocaleDateString()}\n\n**Agreement to Terms:** By accessing ${pageName}, you agree to these terms.\n\n**Use of Service:**\n- You must be 18+ to make purchases\n- Provide accurate information\n- Use the service lawfully\n\n**Intellectual Property:** All content, logos, and trademarks are owned by ${businessName || 'us'}.\n\n**Product Information:**\n- We strive for accuracy but cannot guarantee all details\n- Prices subject to change without notice\n- Products subject to availability\n\n**Limitation of Liability:** We are not liable for indirect or consequential damages.\n\n**Governing Law:** These terms are governed by applicable local laws.\n\n**Contact:** For questions about these terms, please contact us.`,
                `**Terms & Conditions**\n\nWelcome to ${pageName}. By using our service, you agree to:\n\n- Provide accurate account information\n- Use the platform responsibly and legally\n- Respect our intellectual property rights\n- Accept our pricing and product availability policies\n\n**Your Account:** You're responsible for maintaining account security.\n\n**Orders:** All orders subject to acceptance and availability.\n\n**Modifications:** We reserve the right to update these terms. Continued use constitutes acceptance.\n\nQuestions? We're here to help!`
            ]
        }
    };

    const generateWithAI = async () => {
        setIsGenerating(true);
        setGeneratedContent('');

        try {
            // Try external AI first
            const result = await generateWithExternalAI();
            if (result) {
                setGeneratedContent(result);
                toast.success('Content generated with AI!');
                setIsGenerating(false);
                return;
            }
        } catch (error) {
            console.log('External AI failed, using template...');
        }

        // Final fallback to templates
        const template = getRandomTemplate();
        setGeneratedContent(template);
        toast.info('Generated from template');
        setIsGenerating(false);
    };

    const generateWithExternalAI = async (): Promise<string | null> => {
        try {
            const prompt = customPrompt || `Generate a professional ${contentTemplates[contentType].label.toLowerCase()} for a product page called "${pageName}"${businessName ? ` for ${businessName}` : ''}. Make it clear, concise, and customer-friendly.`;

            const response = await fetch('/api/ai/generate-content', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt,
                    contentType,
                    pageName,
                    businessName
                })
            });

            if (!response.ok) throw new Error('External AI failed');

            const data = await response.json();
            return data.content || null;
        } catch (error) {
            console.error('External AI error:', error);
            return null;
        }
    };



    const getRandomTemplate = (): string => {
        const templates = contentTemplates[contentType].templates;
        return templates[Math.floor(Math.random() * templates.length)];
    };

    const handleUseContent = () => {
        if (generatedContent) {
            onContentGenerated(contentType, generatedContent);
            toast.success('Content applied!');
            setIsOpen(false);
            setGeneratedContent('');
            setCustomPrompt('');
        }
    };

    const handleCopy = () => {
        if (generatedContent) {
            navigator.clipboard.writeText(generatedContent);
            toast.success('Copied to clipboard!');
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-900/30">
                    <Sparkles className="h-4 w-4" />
                    AI Assistant
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
                        <Sparkles className="h-5 w-5 text-indigo-600" />
                        AI Assistant
                    </DialogTitle>
                    <DialogDescription>
                        Generate professional content for your product page using AI, with smart fallbacks to ensure you always get quality results.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="contentType">Content Type</Label>
                        <Select value={contentType} onValueChange={(value: ContentType) => setContentType(value)}>
                            <SelectTrigger id="contentType">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="description">Page Description</SelectItem>
                                <SelectItem value="shipping">Shipping Policy</SelectItem>
                                <SelectItem value="returns">Returns & Exchanges</SelectItem>
                                <SelectItem value="privacy">Privacy Policy</SelectItem>
                                <SelectItem value="terms">Terms of Service</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="customPrompt">Custom Instructions (Optional)</Label>
                        <Textarea
                            id="customPrompt"
                            value={customPrompt}
                            onChange={(e) => setCustomPrompt(e.target.value)}
                            placeholder="e.g., Focus on eco-friendly practices, mention 24/7 support..."
                            rows={2}
                        />
                    </div>

                    <Button
                        onClick={generateWithAI}
                        disabled={isGenerating}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Generating Content...
                            </>
                        ) : (
                            <>
                                <Sparkles className="h-4 w-4 mr-2" />
                                Generate Content
                            </>
                        )}
                    </Button>

                    {generatedContent && (
                        <Card className="border-purple-200 bg-purple-50/50">
                            <CardHeader>
                                <CardTitle className="text-base flex items-center justify-between">
                                    Generated {contentTemplates[contentType].label}
                                    <div className="flex gap-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleCopy}
                                            title="Copy to clipboard"
                                        >
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={generateWithAI}
                                            title="Regenerate"
                                        >
                                            <RefreshCw className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Textarea
                                    value={generatedContent}
                                    onChange={(e) => setGeneratedContent(e.target.value)}
                                    rows={12}
                                    className="font-mono text-sm bg-white"
                                />
                                <div className="flex gap-2 mt-4">
                                    <Button onClick={handleUseContent} className="flex-1">
                                        Use This Content
                                    </Button>
                                    <Button variant="outline" onClick={() => setGeneratedContent('')}>
                                        Clear
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-4 dark:border-blue-900/30 dark:bg-blue-900/10">
                        <div className="flex items-center gap-2 mb-3">
                            <Sparkles className="h-4 w-4 text-blue-500" />
                            <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100">How it works</h4>
                        </div>
                        <ul className="text-xs text-blue-800/80 dark:text-blue-200/80 space-y-2">
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 mt-1" />
                                <span><strong>Cloud AI:</strong> First tries to generate content using advanced AI models</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 mt-1" />
                                <span><strong>Templates:</strong> Professional fallback templates are used if AI is offline</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
