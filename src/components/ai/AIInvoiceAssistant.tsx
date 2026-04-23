'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bot, Zap, CheckCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import aiInvoiceGeneratorService, { InvoiceSuggestion } from '@/services/aiInvoiceGeneratorService';
import { useUser } from '@/firebase/auth/use-user';

interface AIInvoiceAssistantProps {
  clientId?: string;
  onSuggestionApply: (field: string, value: any) => void;
  onAutoFill?: (suggestions: InvoiceSuggestion[]) => void;
}

export function AIInvoiceAssistant({
  clientId,
  onSuggestionApply,
  onAutoFill,
}: AIInvoiceAssistantProps) {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<InvoiceSuggestion[]>([]);
  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (user && clientId) {
      loadSuggestions();
    }
  }, [user, clientId]);

  const loadSuggestions = async () => {
    if (!user || !clientId) return;

    setLoading(true);
    try {
      const suggestions = await aiInvoiceGeneratorService.autoFillInvoice(user.uid, {
        clientId,
      });

      setSuggestions(suggestions);
      onAutoFill?.(suggestions);
    } catch (error: any) {
      console.error('Error loading suggestions:', error);
      // Don't show error to user - they can still create invoices manually
      // The invoice form already has all manual inputs
    } finally {
      setLoading(false);
    }
  };

  const handleApplySuggestion = (suggestion: InvoiceSuggestion) => {
    onSuggestionApply(suggestion.field, suggestion.value);
    setAppliedSuggestions((prev) => new Set([...prev, suggestion.field]));
    toast.success(`Applied ${suggestion.field} suggestion`);
  };

  const handleApplyAll = () => {
    suggestions.forEach((suggestion) => {
      if (!appliedSuggestions.has(suggestion.field)) {
        onSuggestionApply(suggestion.field, suggestion.value);
      }
    });
    setAppliedSuggestions(new Set(suggestions.map((s) => s.field)));
    toast.success('Applied all suggestions');
  };

  if (!clientId) {
    return (
      <Card className="border-dashed bg-gray-50/50 dark:bg-gray-900/20">
        <CardContent className="p-6 text-center">
          <Bot className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
          <p className="text-sm text-muted-foreground">
            Select a client to see AI-powered invoice suggestions
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Analyzing invoice history...</p>
        </CardContent>
      </Card>
    );
  }

  if (suggestions.length === 0) {
    return (
      <Card className="border-dashed bg-gray-50/50 dark:bg-gray-900/20">
        <CardContent className="p-6 text-center">
          <Bot className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
          <p className="text-sm text-muted-foreground mb-2">
            No AI suggestions available yet.
          </p>
          <p className="text-xs text-muted-foreground">
            AI suggestions will appear as you create more invoices with this client.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-indigo-100 dark:border-indigo-900/50 shadow-sm overflow-hidden">
      <CardHeader className="bg-indigo-50/50 dark:bg-indigo-950/20 border-b border-indigo-100/50 dark:border-indigo-900/30">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-indigo-900 dark:text-indigo-100">
              <Bot className="h-5 w-5 text-indigo-600" />
              AI Invoice Assistant
            </CardTitle>
            <CardDescription className="text-indigo-700/70 dark:text-indigo-300/70">
              Smart suggestions based on your history
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleApplyAll}
            className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-900/30"
            disabled={suggestions.every((s) => appliedSuggestions.has(s.field))}
          >
            <Zap className="h-4 w-4 mr-2" />
            Apply All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.map((suggestion, index) => {
          const isApplied = appliedSuggestions.has(suggestion.field);
          return (
            <div
              key={index}
              className={`flex items-start justify-between p-3 border rounded-lg transition-colors ${
                isApplied
                  ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800'
                  : 'hover:bg-muted/50'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm capitalize">
                    {suggestion.field.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <Badge
                    variant="outline"
                    className={
                      suggestion.confidence > 0.8
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200'
                        : suggestion.confidence > 0.6
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 border-yellow-200'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                    }
                  >
                    {Math.round(suggestion.confidence * 100)}% confident
                  </Badge>
                  {isApplied && (
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mb-2">{suggestion.reason}</p>
                <div className="text-sm">
                  {suggestion.field === 'items' && Array.isArray(suggestion.value) ? (
                    <div className="space-y-1">
                      {suggestion.value.slice(0, 3).map((item: any, i: number) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="text-muted-foreground">•</span>
                          <span>
                            {item.description} - ${item.price?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                      ))}
                      {suggestion.value.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{suggestion.value.length - 3} more items
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="font-mono bg-muted px-2 py-1 rounded text-xs">
                      {typeof suggestion.value === 'object'
                        ? JSON.stringify(suggestion.value)
                        : String(suggestion.value)}
                    </span>
                  )}
                </div>
              </div>
              {!isApplied && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleApplySuggestion(suggestion)}
                >
                  Apply
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

