'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  TrendingUp, 
  Users, 
  ShoppingCart, 
  Bot, 
  Loader2, 
  Zap,
  ArrowUpRight,
  Target,
  BrainCircuit,
  BarChart3
} from 'lucide-react';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useUser } from '@/firebase/auth/use-user';
import ReactMarkdown from 'react-markdown';
import { 
  generateSalesForecastingSummary, 
  generateChurnAnalysis,
  generateInventorySummary 
} from '@/lib/services/ai-insights';
import { toast } from 'sonner';

export default function SmartInsightsTab() {
  const { user } = useUser();
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [insights, setInsights] = useState<{
    sales?: string;
    churn?: string;
    inventory?: string;
  }>({});

  const { data: orders } = useCollection(user ? 'orders' : null, {
    whereConditions: [{ field: 'userId', operator: '==', value: user?.uid }],
    limitCount: 50
  });

  const { data: contacts } = useCollection(user ? `users/${user?.uid}/contacts` : null, {
    limitCount: 50
  });

  const { data: inventory } = useCollection(user ? `users/${user?.uid}/inventory` : null, {
    limitCount: 100
  });

  const stats = useMemo(() => {
    if (!orders) return null;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const avgRevenue = totalRevenue / (orders.length || 1);
    return {
      totalRevenue,
      avgRevenue,
      orderCount: orders.length
    };
  }, [orders]);

  const handleGenerateSalesForecast = async () => {
    if (!stats) return;
    setIsGenerating('sales');
    try {
      const forecast = await generateSalesForecastingSummary({
        averageRevenue: stats.avgRevenue,
        growthRate: 15, // Dynamic growth rate could be calculated
        totalForecast: stats.totalRevenue * 1.15,
        pipelineValue: stats.totalRevenue * 0.5,
        wonDealsCount: stats.orderCount,
        wonDealsValue: stats.totalRevenue
      });
      setInsights(prev => ({ ...prev, sales: forecast }));
      toast.success('Sales forecast generated!');
    } catch (error) {
      toast.error('Forecasting failed');
    } finally {
      setIsGenerating(null);
    }
  };

  const handleGenerateChurnAnalysis = async () => {
    if (!contacts || contacts.length === 0) {
      toast.error('Not enough customer data');
      return;
    }
    setIsGenerating('churn');
    try {
      const churn = await generateChurnAnalysis(contacts.map(c => ({
        name: c.name,
        totalSpent: c.totalSpent || 0,
        totalOrders: c.totalOrders || 0,
        lastPurchaseDate: c.lastPurchaseDate
      })));
      setInsights(prev => ({ ...prev, churn: churn }));
      toast.success('Customer analysis complete!');
    } catch (error) {
      toast.error('Churn analysis failed');
    } finally {
      setIsGenerating(null);
    }
  };

  const handleGenerateInventoryHealth = async () => {
    if (!inventory) return;
    setIsGenerating('inventory');
    try {
      const lowStockCount = inventory.filter(p => (p.quantity || 0) <= (p.lowStockThreshold || 5)).length;
      const totalValue = inventory.reduce((sum, p) => sum + ((p.price || 0) * (p.quantity || 0)), 0);
      const health = await generateInventorySummary({
        totalProducts: inventory.length,
        totalValue: totalValue,
        categoryCount: new Set(inventory.map(p => p.category)).size,
        lowStockCount,
        outOfStockCount: inventory.filter(p => (p.quantity || 0) <= 0).length
      });
      setInsights(prev => ({ ...prev, inventory: health }));
      toast.success('Inventory health check complete!');
    } catch (error) {
      toast.error('Inventory analysis failed');
    } finally {
      setIsGenerating(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-500 animate-pulse" />
            Smart Business Advisor
          </h2>
          <p className="text-muted-foreground text-sm font-medium">AI-powered intelligence to grow your business faster</p>
        </div>
        <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 px-3 py-1 font-bold">
           BETA INSIGHTS
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sales Forecast */}
        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white overflow-hidden relative group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <TrendingUp className="h-24 w-24" />
           </div>
           <CardHeader>
             <CardTitle className="flex items-center gap-2">
               <BarChart3 className="h-5 w-5" />
               Sales Forecasting
             </CardTitle>
             <CardDescription className="text-blue-100">Predict future revenue trends</CardDescription>
           </CardHeader>
           <CardContent>
             <Button 
               onClick={handleGenerateSalesForecast} 
               disabled={isGenerating === 'sales'}
               className="w-full bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl h-11"
             >
               {isGenerating === 'sales' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
               Generate Forecast
             </Button>
           </CardContent>
        </Card>

        {/* Customer Churn */}
        <Card className="border-0 shadow-xl bg-gradient-to-br from-pink-600 to-rose-700 text-white overflow-hidden relative group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Users className="h-24 w-24" />
           </div>
           <CardHeader>
             <CardTitle className="flex items-center gap-2">
               <Target className="h-5 w-5" />
               Churn Analysis
             </CardTitle>
             <CardDescription className="text-pink-100">Identify at-risk VIP customers</CardDescription>
           </CardHeader>
           <CardContent>
             <Button 
               onClick={handleGenerateChurnAnalysis} 
               disabled={isGenerating === 'churn'}
               className="w-full bg-white text-pink-700 hover:bg-pink-50 font-bold rounded-xl h-11"
             >
               {isGenerating === 'churn' ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4 mr-2" />}
               Analyze Retention
             </Button>
           </CardContent>
        </Card>

        {/* Inventory Health */}
        <Card className="border-0 shadow-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white overflow-hidden relative group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShoppingCart className="h-24 w-24" />
           </div>
           <CardHeader>
             <CardTitle className="flex items-center gap-2">
               <BrainCircuit className="h-5 w-5" />
               Inventory Health
             </CardTitle>
             <CardDescription className="text-orange-100">Stock & profitability audit</CardDescription>
           </CardHeader>
           <CardContent>
             <Button 
               onClick={handleGenerateInventoryHealth} 
               disabled={isGenerating === 'inventory'}
               className="w-full bg-white text-orange-700 hover:bg-orange-50 font-bold rounded-xl h-11"
             >
               {isGenerating === 'inventory' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
               Check Health
             </Button>
           </CardContent>
        </Card>
      </div>

      <div className="space-y-6 mt-8">
        {Object.entries(insights).map(([key, value]) => (
          <Card key={key} className="border-0 shadow-lg bg-white dark:bg-gray-800/50 overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
             <CardHeader className="bg-gray-50 dark:bg-gray-900/50 border-b py-4">
               <div className="flex items-center gap-2">
                 <div className={`p-1.5 rounded-lg ${
                   key === 'sales' ? 'bg-blue-100 text-blue-600' :
                   key === 'churn' ? 'bg-pink-100 text-pink-600' :
                   'bg-orange-100 text-orange-600'
                 }`}>
                   {key === 'sales' ? <TrendingUp className="h-4 w-4" /> :
                    key === 'churn' ? <Target className="h-4 w-4" /> :
                    <ShoppingCart className="h-4 w-4" />}
                 </div>
                 <CardTitle className="text-lg font-black uppercase tracking-tight">
                   {key === 'sales' ? 'Sales Projection' :
                    key === 'churn' ? 'Customer Retention Strategy' :
                    'Inventory & Profitability Audit'}
                 </CardTitle>
               </div>
             </CardHeader>
             <CardContent className="p-6">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <ReactMarkdown>{value}</ReactMarkdown>
                </div>
             </CardContent>
          </Card>
        ))}

        {!Object.keys(insights).length && (
          <div className="py-20 text-center bg-gray-50 dark:bg-gray-900/40 rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-800">
             <div className="max-w-md mx-auto">
                <div className="bg-white dark:bg-gray-800 h-20 w-20 rounded-3xl shadow-xl flex items-center justify-center mx-auto mb-6">
                   <Bot className="h-10 w-10 text-indigo-600" />
                </div>
                <h3 className="text-xl font-black mb-2">Your Smart Assistant is Ready</h3>
                <p className="text-muted-foreground text-sm font-medium mb-8">
                  Generate your first set of insights above to start receiving intelligent recommendations for your business.
                </p>
                <div className="flex items-center justify-center gap-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                   <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-yellow-500" /> Real-time Data</span>
                   <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-yellow-500" /> AI-Powered</span>
                   <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-yellow-500" /> Actionable</span>
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
