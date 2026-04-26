'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, DollarSign, Calendar, Tag, CheckCircle, XCircle, Loader2, Sparkles, FileText } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { FeatureLock } from '@/components/FeatureLock';
import { generateExpenseSummary, type ExpenseMetrics } from '@/lib/services/ai-insights';

const expenseCategories = [
  'Office Supplies',
  'Travel',
  'Utilities',
  'Marketing',
  'Software',
  'Equipment',
  'Rent',
  'Other'
];

export default function ExpensesPage() {
  return (
    <FeatureLock feature="expenses" featureName="Expense Tracking">
      <ExpensesContent />
    </FeatureLock>
  );
}

function ExpensesContent() {
  const { user } = useUser();
  const { data: expenses, loading } = useCollection(
    user ? `users/${user.uid}/expenses` : null,
    { limitCount: 50 } // Reduced for 60-80% less data loaded
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(expenseCategories[0]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  const handleAddExpense = async () => {
    if (!user || !description || !amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    try {
      const expenseData = {
        description,
        amount: parseFloat(amount),
        category,
        date,
        notes: notes.trim() || '',
        status: 'pending', // Add status field for approval workflow
        createdBy: user.uid, // Track who created the expense
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, `users/${user.uid}/expenses`), expenseData);

      toast.success('Expense added successfully!');

      // Send email notification to owner/admin about new expense
      try {
        const roleService = (await import('@/services/roleService')).default;
        const userRole = await roleService.getUserRole(user.uid);
        const ownerId = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;

        // Get owner's email
        const { doc: firestoreDoc, getDoc } = await import('firebase/firestore');
        const ownerDoc = await getDoc(firestoreDoc(db, 'users', ownerId));
        if (ownerDoc.exists()) {
          const ownerData = ownerDoc.data();
          const ownerEmail = ownerData.email;

          if (ownerEmail && ownerId !== user.uid) {
            // Only send if expense creator is not the owner
            const { emailNotifications } = await import('@/lib/utils/emailNotifications');
            await emailNotifications.expenseCreated({
              to: ownerEmail,
              amount: parseFloat(amount).toFixed(2),
              description: description,
              variables: {
                name: ownerData.name || 'Owner',
                employeeName: user.displayName || user.email || 'Staff Member',
                category: category,
                companyName: 'BlizFlow',
              },
            });
          }
        }
      } catch (emailError) {
        console.error('Failed to send expense creation email:', emailError);
        // Don't fail if email fails
      }
      setIsDialogOpen(false);
      setDescription('');
      setAmount('');
      setCategory(expenseCategories[0]);
      setDate(new Date().toISOString().split('T')[0]);
      setNotes('');
    } catch (error) {
      console.error('Error adding expense:', error);
      toast.error('Failed to add expense');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this expense?')) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/expenses`, expenseId));
      toast.success('Expense deleted successfully!');
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast.error('Failed to delete expense');
    }
  };

  const handleApproveExpense = async (expense: any) => {
    if (!user) return;

    setApprovingId(expense.id);
    try {
      await updateDoc(doc(db, `users/${user.uid}/expenses`, expense.id), {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        approvedBy: user.uid,
        updatedAt: new Date().toISOString(),
      });

      toast.success('Expense approved successfully!');

      // Send email notification to expense submitter (if different from approver)
      if (expense.createdBy && expense.createdBy !== user.uid) {
        try {
          const submitterDoc = await getDoc(doc(db, 'users', expense.createdBy));
          if (submitterDoc.exists()) {
            const submitterData = submitterDoc.data();
            const submitterEmail = submitterData.email;

            if (submitterEmail) {
              const { emailNotifications } = await import('@/lib/utils/emailNotifications');
              await emailNotifications.expenseApproved({
                to: submitterEmail,
                amount: (expense.amount || 0).toFixed(2),
                description: expense.description || '',
                category: expense.category || '',
                variables: {
                  name: submitterData.name || 'User',
                  companyName: 'BlizFlow',
                },
              });
            }
          }
        } catch (emailError) {
          console.error('Failed to send expense approval email:', emailError);
          // Don't fail if email fails
        }
      }
    } catch (error) {
      console.error('Error approving expense:', error);
      toast.error('Failed to approve expense');
    } finally {
      setApprovingId(null);
    }
  };

  const handleRejectExpense = async (expense: any) => {
    if (!user) return;

    const reason = prompt('Please provide a reason for rejection (optional):');

    setRejectingId(expense.id);
    try {
      await updateDoc(doc(db, `users/${user.uid}/expenses`, expense.id), {
        status: 'rejected',
        rejectedAt: new Date().toISOString(),
        rejectedBy: user.uid,
        rejectionReason: reason || '',
        updatedAt: new Date().toISOString(),
      });

      toast.success('Expense rejected successfully!');

      // Send email notification to expense submitter (if different from approver)
      if (expense.createdBy && expense.createdBy !== user.uid) {
        try {
          const submitterDoc = await getDoc(doc(db, 'users', expense.createdBy));
          if (submitterDoc.exists()) {
            const submitterData = submitterDoc.data();
            const submitterEmail = submitterData.email;

            if (submitterEmail) {
              const { emailNotifications } = await import('@/lib/utils/emailNotifications');
              await emailNotifications.expenseRejected({
                to: submitterEmail,
                amount: (expense.amount || 0).toFixed(2),
                reason: reason || 'No reason provided',
                description: expense.description || '',
                category: expense.category || '',
                variables: {
                  name: submitterData.name || 'User',
                  companyName: 'BlizFlow',
                },
              });
            }
          }
        } catch (emailError) {
          console.error('Failed to send expense rejection email:', emailError);
          // Don't fail if email fails
        }
      }
    } catch (error) {
      console.error('Error rejecting expense:', error);
      toast.error('Failed to reject expense');
    } finally {
      setRejectingId(null);
    }
  };

  const totalExpenses = expenses?.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0) || 0;
  const expensesByCategory = expenses?.reduce((acc: any, exp: any) => {
    acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
    return acc;
  }, {}) || {};

  const thisMonthExpenses = expenses?.filter((exp: any) => {
    const expDate = new Date(exp.date);
    const now = new Date();
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  }).reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0) || 0;

  const lastMonthExpenses = expenses?.filter((exp: any) => {
    const expDate = new Date(exp.date);
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return expDate.getMonth() === lastMonth.getMonth() && expDate.getFullYear() === lastMonth.getFullYear();
  }).reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0) || 0;

  const handleGenerateAISummary = async () => {
    if (!expenses || expenses.length === 0) {
      toast.error('No expenses to analyze. Please add expenses first.');
      return;
    }

    setIsGeneratingSummary(true);
    try {
      const expenseMetrics: ExpenseMetrics = {
        totalExpenses: thisMonthExpenses || totalExpenses,
        expenseCount: expenses.length,
        expensesByCategory,
        period: 'month',
        previousPeriodExpenses: lastMonthExpenses > 0 ? lastMonthExpenses : undefined,
        averageExpense: expenses.length > 0 ? totalExpenses / expenses.length : undefined,
        largestExpense: expenses.length > 0 ? Math.max(...expenses.map((e: any) => e.amount || 0)) : undefined,
        smallestExpense: expenses.length > 0 ? Math.min(...expenses.map((e: any) => e.amount || 0)) : undefined,
      };
      const summary = await generateExpenseSummary(expenseMetrics);
      setAiSummary(summary);
    } catch (error: any) {
      console.error('Error generating expense summary:', error);
      toast.error(error.message || 'Failed to generate expense summary. Please check your AI API configuration.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 max-w-7xl">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Expense Tracking
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">Track and manage your business expenses</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Expense
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Expense</DialogTitle>
                  <DialogDescription>Record a new business expense</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Description *</Label>
                    <Input
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What was this expense for?"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount ($) *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {expenseCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any additional details or context..."
                      className="min-h-[100px] resize-none"
                    />
                  </div>
                  <Button type="button" onClick={handleAddExpense} disabled={isSaving} className="w-full">
                    {isSaving ? 'Adding...' : 'Add Expense'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 border-l-red-500 dark:border-l-red-400">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Expenses</CardTitle>
              <div className="p-2 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-900/20 rounded-lg">
                <DollarSign className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">${totalExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 border-l-blue-500 dark:border-l-blue-400">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">This Month</CardTitle>
              <div className="p-2 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-900/20 rounded-lg">
                <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ${expenses?.filter((exp: any) => {
                  const expDate = new Date(exp.date);
                  const now = new Date();
                  return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
                }).reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0).toFixed(2) || '0.00'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Current month</p>
            </CardContent>
          </Card>
          <Card className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all border-l-4 border-l-purple-500 dark:border-l-purple-400">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Categories</CardTitle>
              <div className="p-2 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-900/20 rounded-lg">
                <Tag className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">{Object.keys(expensesByCategory).length}</div>
              <p className="text-xs text-muted-foreground mt-1">Active categories</p>
            </CardContent>
          </Card>
        </div>

        {/* AI Summary Section */}
        {expenses && expenses.length > 0 && (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0 mb-6">
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    AI Expense Summary
                  </CardTitle>
                  <CardDescription>Get AI-powered insights about your expenses</CardDescription>
                </div>
                <Button
                  onClick={handleGenerateAISummary}
                  disabled={isGeneratingSummary}
                  variant="outline"
                  className="border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-900/20"
                >
                  {isGeneratingSummary ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Summary
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            {aiSummary && (
              <CardContent>
                <div className="prose dark:prose-invert max-w-none">
                  <ReactMarkdown>
                    {(aiSummary || '')
                      .replace(/<br\s*\/?>/gi, '\n')
                      .replace(/\\n/g, '\n')}
                  </ReactMarkdown>
                </div>
              </CardContent>
            )}
          </Card>
        )}

        {/* Expenses List */}
        {loading ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center">
                <DollarSign className="h-8 w-8 animate-pulse text-blue-600 dark:text-blue-400 mb-4" />
                <p className="text-center text-muted-foreground">Loading expenses...</p>
              </div>
            </CardContent>
          </Card>
        ) : !expenses || expenses.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-16 text-center">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-red-100 to-rose-100 dark:from-red-900/30 dark:to-rose-900/30 rounded-full flex items-center justify-center">
                  <DollarSign className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No expenses recorded yet</h3>
                <p className="text-muted-foreground mb-6">Get started by adding your first expense</p>
                <Button onClick={() => setIsDialogOpen(true)} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Expense
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {expenses.map((expense: any) => (
              <Card
                key={expense.id}
                className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all duration-200 border-l-4 border-l-red-500 dark:border-l-red-400 group"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100 mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                        {expense.description}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <div className="p-1 bg-purple-50 dark:bg-purple-900/20 rounded">
                            <Tag className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                          </div>
                          {expense.category}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <div className="p-1 bg-blue-50 dark:bg-blue-900/20 rounded">
                            <Calendar className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                          </div>
                          {new Date(expense.date).toLocaleDateString()}
                        </span>
                      </div>
                      {expense.notes && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 flex gap-2">
                           <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                           <p className="text-xs text-muted-foreground leading-relaxed italic">
                             {expense.notes}
                           </p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                      {/* Status Badge */}
                      {expense.status === 'approved' && (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-300 dark:border-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Approved
                        </Badge>
                      )}
                      {expense.status === 'rejected' && (
                        <Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-300 dark:border-red-800">
                          <XCircle className="h-3 w-3 mr-1" />
                          Rejected
                        </Badge>
                      )}
                      {(expense.status === 'pending' || !expense.status) && (
                        <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-300 dark:border-yellow-800">
                          Pending
                        </Badge>
                      )}

                      <span className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
                        ${expense.amount?.toFixed(2) || '0.00'}
                      </span>

                      {/* Approve/Reject buttons (only show for pending expenses) */}
                      {(expense.status === 'pending' || !expense.status) && (
                        <>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleApproveExpense(expense)}
                            disabled={approvingId === expense.id}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/20 border-green-200 dark:border-green-800"
                            title="Approve Expense"
                          >
                            {approvingId === expense.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => handleRejectExpense(expense)}
                            disabled={rejectingId === expense.id}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                            title="Reject Expense"
                          >
                            {rejectingId === expense.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <XCircle className="h-4 w-4" />
                            )}
                          </Button>
                        </>
                      )}

                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteExpense(expense.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
