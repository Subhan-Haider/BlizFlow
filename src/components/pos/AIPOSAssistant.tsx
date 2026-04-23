'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bot, TrendingUp, AlertCircle, Lightbulb, Package, Users, DollarSign, Loader2 } from 'lucide-react';
import aiPOSService, { ProductSuggestion, SalesInsight, CustomerRecommendation } from '@/services/aiPOSService';
import { toast } from 'sonner';

interface AIPOSAssistantProps {
  userId: string;
  currentCart?: Array<{ id: string; name: string; category?: string }>;
  customerEmail?: string;
  customerName?: string;
  onProductAdd?: (productId: string) => void;
}

export default function AIPOSAssistant({
  userId,
  currentCart,
  customerEmail,
  customerName,
  onProductAdd,
}: AIPOSAssistantProps) {
  const [loading, setLoading] = useState(false);
  const [productSuggestions, setProductSuggestions] = useState<ProductSuggestion[]>([]);
  const [salesInsights, setSalesInsights] = useState<SalesInsight[]>([]);
  const [customerRecommendation, setCustomerRecommendation] = useState<CustomerRecommendation | null>(null);
  const [activeTab, setActiveTab] = useState<'suggestions' | 'insights' | 'customer'>('suggestions');

  useEffect(() => {
    loadAIData();
  }, [userId, currentCart, customerEmail, customerName]);

  const loadAIData = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      // Load product suggestions
      const suggestions = await aiPOSService.getProductRecommendations(
        userId,
        currentCart,
        customerEmail
      );
      setProductSuggestions(suggestions);

      // Load sales insights
      const insights = await aiPOSService.getSalesInsights(userId);
      setSalesInsights(insights);

      // Load customer recommendations
      if (customerEmail || customerName) {
        const recommendation = await aiPOSService.getCustomerRecommendations(
          userId,
          customerEmail,
          customerName
        );
        setCustomerRecommendation(recommendation);
        if (recommendation) {
          setActiveTab('customer');
        }
      }
    } catch (error) {
      console.error('Error loading AI data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'trend':
        return <TrendingUp className="h-4 w-4" />;
      case 'alert':
        return <AlertCircle className="h-4 w-4" />;
      case 'recommendation':
        return <Lightbulb className="h-4 w-4" />;
      default:
        return <Bot className="h-4 w-4" />;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'trend':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'alert':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'recommendation':
        return 'bg-green-50 text-green-700 border-green-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <Card className="border-2 border-indigo-200 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/30 to-blue-50/30 dark:from-indigo-950/10 dark:to-blue-950/10">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-600 shadow-sm">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <CardTitle className="text-lg">AI Assistant</CardTitle>
          </div>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Tabs */}
        <div className="flex gap-2 border-b">
          <button
            onClick={() => setActiveTab('suggestions')}
            className={`px-3 py-1.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'suggestions'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <Package className="h-4 w-4 inline mr-1.5" />
            Products
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`px-3 py-1.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'insights'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <TrendingUp className="h-4 w-4 inline mr-1.5" />
            Insights
          </button>
          {customerRecommendation && (
            <button
              onClick={() => setActiveTab('customer')}
              className={`px-3 py-1.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'customer'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Users className="h-4 w-4 inline mr-1.5" />
              Customer
            </button>
          )}
        </div>

        {/* Product Suggestions */}
        {activeTab === 'suggestions' && (
          <div className="space-y-2">
            {productSuggestions.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                {currentCart && currentCart.length > 0
                  ? 'No product suggestions available'
                  : 'Add items to cart to get AI recommendations'}
              </p>
            ) : (
              productSuggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-sm text-gray-900">{suggestion.productName}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{suggestion.reason}</div>
                    {suggestion.price && (
                      <div className="text-xs font-semibold text-green-600 mt-1">
                        ${suggestion.price.toFixed(2)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {(suggestion.confidence * 100).toFixed(0)}%
                    </Badge>
                    {onProductAdd && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          onProductAdd(suggestion.productId);
                          toast.success(`Added ${suggestion.productName}`);
                        }}
                        className="h-8 px-3"
                      >
                        Add
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Sales Insights */}
        {activeTab === 'insights' && (
          <div className="space-y-2">
            {salesInsights.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                No insights available yet. Make some sales to get AI insights!
              </p>
            ) : (
              salesInsights.map((insight, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border ${getInsightColor(insight.type)}`}
                >
                  <div className="flex items-start gap-2">
                    {getInsightIcon(insight.type)}
                    <div className="flex-1">
                      <div className="font-semibold text-sm mb-1">{insight.title}</div>
                      <div className="text-xs opacity-90">{insight.message}</div>
                      {insight.action && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="mt-2 h-7 text-xs"
                          onClick={() => toast.info(`Action: ${insight.action}`)}
                        >
                          {insight.action}
                        </Button>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {(insight.confidence * 100).toFixed(0)}%
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Customer Recommendations */}
        {activeTab === 'customer' && customerRecommendation && (
          <div className="space-y-3">
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="font-semibold text-sm text-blue-900 mb-1">
                Recommendations for {customerRecommendation.customerName || customerRecommendation.customerEmail}
              </div>
              <div className="text-xs text-blue-700">{customerRecommendation.reason}</div>
              {customerRecommendation.discountSuggestion && (
                <div className="mt-2 text-sm font-semibold text-green-600">
                  Suggested Discount: {customerRecommendation.discountSuggestion}%
                </div>
              )}
            </div>

            {customerRecommendation.recommendedProducts.length > 0 ? (
              <div className="space-y-2">
                {customerRecommendation.recommendedProducts.map((product, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200"
                  >
                    <div className="flex-1">
                      <div className="font-semibold text-sm text-gray-900">{product.productName}</div>
                      <div className="text-xs text-gray-600 mt-0.5">{product.reason}</div>
                      {product.price && (
                        <div className="text-xs font-semibold text-green-600 mt-1">
                          ${product.price.toFixed(2)}
                        </div>
                      )}
                    </div>
                    {onProductAdd && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          onProductAdd(product.productId);
                          toast.success(`Added ${product.productName}`);
                        }}
                        className="h-8 px-3"
                      >
                        Add
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">
                No specific recommendations for this customer yet
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

