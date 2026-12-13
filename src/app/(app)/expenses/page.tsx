'use client';

type CRMMetrics = any;
const generateCRMSummary = async (m: any) => "";
type BusinessMetrics = any;
const generateBusinessSummary = async (m: any) => "";
type ExpenseMetrics = any;
const generateExpenseSummary = async (m: any) => "";
type InventoryMetrics = any;
const generateInventorySummary = async (m: any) => "";
const handleGenerateAISummary = async () => {};



import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { StatCard } from '@/components/professional/StatCard';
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
    <div className="min-w-0">
      <div className="mx-auto w-full max-w-6xl py-3 sm:py-6">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Expense Tracking
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">Review spending and record business expenses.</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Expense
                </Button>
              </DialogTrigger>
              <DialogContent aria-labelledby="add-expense-title" className="max-h-[85dvh] max-w-xl gap-0 bg-card p-0 text-card-foreground shadow-xl backdrop-blur-none">
                <DialogHeader className="border-b border-border/70 px-5 py-4 pr-12 text-left sm:px-6 sm:pr-12">
                  <DialogTitle id="add-expense-title">Add expense</DialogTitle>
                  <DialogDescription>Enter the purchase details and amount.</DialogDescription>
                </DialogHeader>
                <form onSubmit={(event) => { event.preventDefault(); if (!isSaving) void handleAddExpense(); }}>
                  <div className="grid gap-4 p-5 sm:grid-cols-2 sm:px-6">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="description">Description *</Label>
                    <Input
                      id="description"
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What was this expense for?"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount ($) *</Label>
                    <Input
                      id="amount"
                      required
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
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any additional details or context..."
                      className="min-h-[72px] resize-y"
                    />
                  </div>
                  </div>
                  <div className="flex justify-end gap-2 border-t border-border/70 bg-muted/20 px-5 py-3 sm:px-6">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>Cancel</Button>
                    <Button type="submit" disabled={isSaving} className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900">
                      {isSaving ? 'Adding…' : 'Add expense'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          <StatCard title="Total expenses" value={`$${totalExpenses.toFixed(2)}`} icon={DollarSign}
            iconColor="text-amber-700 dark:text-amber-400" description="Recorded expenses" />
          <StatCard title="This month" value={`$${(thisMonthExpenses ?? 0).toFixed(2)}`} icon={Calendar}
            iconColor="text-blue-700 dark:text-blue-400" description="Current calendar month" />
          <StatCard title="Categories" value={Object.keys(expensesByCategory).length} icon={Tag}
            iconColor="text-emerald-700 dark:text-emerald-400" description="Categories used" />
        </div>

        {loading ? (
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center">
                <DollarSign className="h-8 w-8 animate-pulse text-blue-600 dark:text-blue-400 mb-4" />
                <p className="text-center text-muted-foreground">Loading expenses...</p>
              </div>
            </CardContent>
          </Card>
        ) : !expenses || expenses.length === 0 ? (
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardContent className="py-10 text-center">
              <div className="max-w-md mx-auto">
                <div className="mx-auto mb-3 grid size-11 place-items-center rounded-lg bg-emerald-50 dark:bg-emerald-950">
                  <DollarSign className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No expenses recorded yet</h3>
                <p className="text-muted-foreground mb-6">Get started by adding your first expense</p>
                <Button onClick={() => setIsDialogOpen(true)} className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Expense
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
            {expenses.map((expense: any) => (
              <Card
                key={expense.id}
                className="rounded-none border-0 bg-transparent shadow-none"
              >
                <CardContent className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="mb-1 break-words text-base font-semibold text-foreground">
                        {expense.description}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <div className="p-1 bg-emerald-50 dark:bg-emerald-900/20 rounded">
                            <Tag className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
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
                        <div className="mt-2 flex items-start gap-2 text-muted-foreground">
                           <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                           <p className="break-words text-xs leading-relaxed">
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

                      <span className="min-w-[4.5rem] text-right text-base font-semibold tabular-nums text-foreground sm:text-lg">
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
