'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Bot, Copy, Send, RefreshCw, CheckCircle } from 'lucide-react';

// Lazy import for service to avoid module loading issues
let aiEmailGeneratorService: any = null;

const getEmailService = async () => {
  if (!aiEmailGeneratorService) {
    try {
      const serviceModule = await import('@/services/aiEmailGeneratorService');
      aiEmailGeneratorService = serviceModule.default;
    } catch (error) {
      console.error('Failed to load email service:', error);
      // Return a mock service that uses templates
      aiEmailGeneratorService = {
        generateEmail: async (request: any) => ({
          type: request.type || 'marketing',
          subject: `Email: ${request.purpose || 'Untitled'}`,
          body: `Dear ${request.recipientName || 'Customer'},\n\n${request.purpose || 'This is your email content.'}\n\nBest regards,\nThe Team`,
          tone: request.tone || 'professional',
        }),
        generateVariations: async (request: any) => [],
      };
    }
  }
  return { aiEmailGeneratorService };
};

interface EmailTemplateType {
  type: 'marketing' | 'transactional' | 'notification' | 'follow-up' | 'promotional';
  subject: string;
  body: string;
  tone: 'professional' | 'friendly' | 'formal' | 'casual' | 'persuasive';
  variables?: Record<string, string>;
}

interface AIEmailComposerProps {
  onEmailGenerated?: (email: EmailTemplateType) => void;
  initialType?: EmailTemplateType['type'];
  initialRecipient?: string;
}

function AIEmailComposer({
  onEmailGenerated,
  initialType = 'marketing',
  initialRecipient = '',
}: AIEmailComposerProps) {
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<EmailTemplateType['type']>(initialType);
  const [tone, setTone] = useState<EmailTemplateType['tone']>('professional');
  const [purpose, setPurpose] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState(initialRecipient);
  const [keyPoints, setKeyPoints] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [generatedEmail, setGeneratedEmail] = useState<EmailTemplateType | null>(null);
  const [variations, setVariations] = useState<EmailTemplateType[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<number | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [manualSubject, setManualSubject] = useState('');
  const [manualBody, setManualBody] = useState('');

  const handleGenerate = async () => {
    if (manualMode) {
      // Manual mode - create email from manual inputs
      if (!manualSubject.trim() || !manualBody.trim()) {
        toast.error('Please enter both subject and body');
        return;
      }
      
      const email: EmailTemplateType = {
        type,
        subject: manualSubject,
        body: manualBody,
        tone,
      };
      
      setGeneratedEmail(email);
      setSelectedVariation(null);
      onEmailGenerated?.(email);
      toast.success('Email created successfully!');
      return;
    }

    // AI mode
    if (!purpose.trim()) {
      toast.error('Please enter the email purpose');
      return;
    }

    setLoading(true);
    try {
      const { aiEmailGeneratorService: service } = await getEmailService();
      const keyPointsArray = keyPoints
        .split('\n')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      const email = await service.generateEmail({
        type,
        purpose,
        recipientName: recipientName || undefined,
        recipientEmail: recipientEmail || undefined,
        tone,
        keyPoints: keyPointsArray.length > 0 ? keyPointsArray : undefined,
        customInstructions: customInstructions || undefined,
      });

      setGeneratedEmail(email);
      setSelectedVariation(null);
      onEmailGenerated?.(email);
      toast.success('Email generated successfully!');
    } catch (error: any) {
      console.error('AI generation failed:', error);
      toast.warning('AI generation failed. Switch to manual mode to write your own email.');
      // Don't set loading to false - let user switch to manual mode
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVariations = async () => {
    if (!purpose.trim()) {
      toast.error('Please enter the email purpose first');
      return;
    }

    setLoading(true);
    try {
      const { aiEmailGeneratorService: service } = await getEmailService();
      const keyPointsArray = keyPoints
        .split('\n')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      const emailVariations = await service.generateVariations({
        type,
        purpose,
        recipientName: recipientName || undefined,
        recipientEmail: recipientEmail || undefined,
        tone,
        keyPoints: keyPointsArray.length > 0 ? keyPointsArray : undefined,
        customInstructions: customInstructions || undefined,
      }, 3);

      setVariations(emailVariations);
      toast.success(`Generated ${emailVariations.length} variations!`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate variations');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const handleUseVariation = (index: number) => {
    setGeneratedEmail(variations[index]);
    setSelectedVariation(index);
  };

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-indigo-600" />
                {manualMode ? 'Manual Email Composer' : 'AI Email Generator'}
              </CardTitle>
              <CardDescription>
                {manualMode 
                  ? 'Write your email manually' 
                  : 'Let AI write professional emails for you. Just describe what you need.'}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setManualMode(!manualMode);
                if (!manualMode) {
                  // Clear AI inputs when switching to manual
                  setPurpose('');
                  setKeyPoints('');
                  setCustomInstructions('');
                }
              }}
            >
              {manualMode ? 'Switch to AI' : 'Write Manually'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {manualMode ? (
            <>
              {/* Manual Mode */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Email Type</Label>
                  <Select value={type} onValueChange={(value) => setType(value as EmailTemplateType['type'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="transactional">Transactional</SelectItem>
                      <SelectItem value="notification">Notification</SelectItem>
                      <SelectItem value="follow-up">Follow-up</SelectItem>
                      <SelectItem value="promotional">Promotional</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Tone</Label>
                  <Select value={tone} onValueChange={(value) => setTone(value as EmailTemplateType['tone'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="persuasive">Persuasive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Subject *</Label>
                <Input
                  placeholder="Enter email subject"
                  value={manualSubject}
                  onChange={(e) => setManualSubject(e.target.value)}
                />
              </div>

              <div>
                <Label>Email Body *</Label>
                <Textarea
                  placeholder="Write your email content here..."
                  value={manualBody}
                  onChange={(e) => setManualBody(e.target.value)}
                  rows={12}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Write your email content. You can use variables like {`{name}`} for personalization.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Recipient Name (optional)</Label>
                  <Input
                    placeholder="John Doe"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Recipient Email (optional)</Label>
                  <Input
                    type="email"
                    placeholder="john@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                  />
                </div>
              </div>

              <Button onClick={handleGenerate} className="w-full">
                <Send className="h-4 w-4 mr-2" />
                Create Email
              </Button>
            </>
          ) : (
            <>
              {/* AI Mode */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Email Type</Label>
                  <Select value={type} onValueChange={(value) => setType(value as EmailTemplateType['type'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="transactional">Transactional</SelectItem>
                      <SelectItem value="notification">Notification</SelectItem>
                      <SelectItem value="follow-up">Follow-up</SelectItem>
                      <SelectItem value="promotional">Promotional</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Tone</Label>
                  <Select value={tone} onValueChange={(value) => setTone(value as EmailTemplateType['tone'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="persuasive">Persuasive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Email Purpose *</Label>
                <Textarea
                  placeholder="e.g., Promote our new product launch, Follow up on a meeting, Send order confirmation..."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  rows={3}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Describe what you want the email to accomplish
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Recipient Name</Label>
                  <Input
                    placeholder="John Doe"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Recipient Email</Label>
                  <Input
                    type="email"
                    placeholder="john@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label>Key Points (one per line)</Label>
                <Textarea
                  placeholder="Point 1&#10;Point 2&#10;Point 3"
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  rows={4}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  List the main points you want to include in the email
                </p>
              </div>

              <div>
                <Label>Custom Instructions (optional)</Label>
                <Textarea
                  placeholder="Any specific requirements or style preferences..."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Button onClick={handleGenerate} disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all active:scale-[0.98]">
                  <Bot className="h-4 w-4 mr-2" />
                  {loading ? 'Generating...' : 'Generate Email'}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleGenerateVariations}
                  disabled={loading || !purpose.trim()}
                  className="flex-1 sm:flex-none"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Variations
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Generated Email */}
      {generatedEmail && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Generated Email</CardTitle>
                <CardDescription>Review and edit the AI-generated email</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(`${generatedEmail.subject}\n\n${generatedEmail.body}`)}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy All
                </Button>
                {onEmailGenerated && (
                  <Button size="sm" onClick={() => onEmailGenerated(generatedEmail)}>
                    <Send className="h-4 w-4 mr-2" />
                    Use Email
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Subject</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input 
                  value={generatedEmail.subject} 
                  onChange={(e) => setGeneratedEmail({ ...generatedEmail, subject: e.target.value })}
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(generatedEmail.subject)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div>
              <Label>Body</Label>
              <div className="flex items-center gap-2 mt-1">
                <Textarea
                  value={generatedEmail.body}
                  onChange={(e) => setGeneratedEmail({ ...generatedEmail, body: e.target.value })}
                  rows={10}
                  className="font-mono text-sm flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(generatedEmail.body)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                You can edit the email content directly
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline">{generatedEmail.type}</Badge>
              <Badge variant="outline">{generatedEmail.tone}</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Variations */}
      {variations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Email Variations</CardTitle>
            <CardDescription>
              Choose from {variations.length} different versions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {variations.map((variation, index) => (
              <Card
                key={index}
                className={`cursor-pointer transition-all ${
                  selectedVariation === index
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
                    : 'hover:border-blue-300'
                }`}
                onClick={() => handleUseVariation(index)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{variation.tone}</Badge>
                      {selectedVariation === index && (
                        <CheckCircle className="h-4 w-4 text-blue-600" />
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUseVariation(index);
                      }}
                    >
                      Use This
                    </Button>
                  </div>
                  <p className="font-semibold text-sm mb-2">{variation.subject}</p>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {variation.body.substring(0, 150)}...
                  </p>
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Export both named and default for compatibility
export { AIEmailComposer };
export default AIEmailComposer;

