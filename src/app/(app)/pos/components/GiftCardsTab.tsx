'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import giftCardService, { GiftCard } from '@/services/giftCardService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Gift, Plus, Mail, Search, Copy, Check, Scan, Calendar, DollarSign, User, Phone, CreditCard, QrCode, Settings } from 'lucide-react';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import { QRCodeSVG } from 'qrcode.react';
import DigitalRewardCard from '@/components/pos/DigitalRewardCard';
import Link from 'next/link';

export default function GiftCardsTab() {
  const { user } = useUser();
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [copiedCard, setCopiedCard] = useState<string | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [sendEmailDialog, setSendEmailDialog] = useState<{ open: boolean; card: GiftCard | null }>({ open: false, card: null });
  const [emailInput, setEmailInput] = useState('');
  const [viewCardDialog, setViewCardDialog] = useState<{ open: boolean; card: GiftCard | null }>({ open: false, card: null });

  const [formData, setFormData] = useState({
    amount: '',
    issuedTo: '',
    issuedEmail: '',
    issuedPhone: '',
    expiryDate: '',
    notes: '',
    cardNumber: '',
    pin: '',
  });

  useEffect(() => {
    if (user) {
      loadGiftCards();
    }
  }, [user]);

  const loadGiftCards = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const cards = await giftCardService.getGiftCards(user.uid);
      setGiftCards(cards);
    } catch (error) {
      console.error('Error loading gift cards:', error);
      toast.error('Failed to load gift cards');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!user || !formData.amount) {
      toast.error('Please enter gift card amount');
      return;
    }

    setLoading(true);
    try {
      // Build gift card data, only including fields that have values
      const giftCardData: any = {
        userId: user.uid,
        amount: parseFloat(formData.amount),
      };

      // Only include optional fields if they have values
      if (formData.issuedTo && formData.issuedTo.trim()) {
        giftCardData.issuedTo = formData.issuedTo.trim();
      }
      if (formData.issuedEmail && formData.issuedEmail.trim()) {
        giftCardData.issuedEmail = formData.issuedEmail.trim();
      }
      if (formData.issuedPhone && formData.issuedPhone.trim()) {
        giftCardData.issuedPhone = formData.issuedPhone.trim();
      }
      if (formData.expiryDate) {
        giftCardData.expiryDate = new Date(formData.expiryDate);
      }
      if (formData.notes && formData.notes.trim()) {
        giftCardData.notes = formData.notes.trim();
      }
      if (formData.cardNumber && formData.cardNumber.trim()) {
        giftCardData.cardNumber = formData.cardNumber.trim();
      }
      if (formData.pin && formData.pin.trim()) {
        giftCardData.pin = formData.pin.trim();
      }

      const result = await giftCardService.createGiftCard(user.uid, giftCardData);

      if (result.success && result.id) {
        toast.success('Gift card created successfully!');
        
        // Send email if provided
        if (formData.issuedEmail && result.cardNumber) {
          try {
            await giftCardService.sendGiftCardEmail(user.uid, result.id, formData.issuedEmail);
            toast.success('Gift card sent via email!');
          } catch (error) {
            console.error('Error sending email:', error);
          }
        }

        setShowCreateDialog(false);
        setFormData({
          amount: '',
          issuedTo: '',
          issuedEmail: '',
          issuedPhone: '',
          expiryDate: '',
          notes: '',
          cardNumber: '',
          pin: '',
        });
        loadGiftCards();
      } else {
        toast.error(result.error || 'Failed to create gift card');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create gift card');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, cardId: string) => {
    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedCard(cardId);
        toast.success('Copied to clipboard!');
        setTimeout(() => setCopiedCard(null), 2000);
      } else {
        // Fallback for older browsers or non-HTTPS contexts
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          const successful = document.execCommand('copy');
          if (successful) {
            setCopiedCard(cardId);
            toast.success('Copied to clipboard!');
            setTimeout(() => setCopiedCard(null), 2000);
          } else {
            toast.error('Failed to copy to clipboard');
          }
        } catch (err) {
          toast.error('Failed to copy to clipboard');
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (error: any) {
      console.error('Error copying to clipboard:', error);
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleSendEmail = async (card: GiftCard, email?: string) => {
    const emailToUse = email || card.issuedEmail;
    if (!emailToUse) {
      // Open dialog to enter email
      setSendEmailDialog({ open: true, card });
      return;
    }

    try {
      const result = await giftCardService.sendGiftCardEmail(user!.uid, card.id!, emailToUse);
      if (result.success) {
        toast.success('Gift card sent via email!');
        setSendEmailDialog({ open: false, card: null });
        setEmailInput('');
        // Update the card's email if we used a new one
        if (email && email !== card.issuedEmail) {
          loadGiftCards(); // Reload to refresh the list
        }
      } else {
        toast.error(result.error || 'Failed to send email');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to send email');
    }
  };

  const handleBarcodeScan = async (barcode: string) => {
    if (!user || !barcode.trim()) return;

    // Try to find gift card by number
    const card = giftCards.find(c => c.cardNumber === barcode || c.cardNumber === barcode.replace(/[^0-9]/g, ''));
    if (card) {
      setSearchQuery(card.cardNumber);
      toast.success(`Found gift card: ${card.cardNumber}`);
      setBarcodeInput('');
      return;
    }

    // Try to get gift card from service
    try {
      const giftCard = await giftCardService.getGiftCardByNumber(user.uid, barcode);
      if (giftCard) {
        setSearchQuery(giftCard.cardNumber);
        toast.success(`Found gift card: ${giftCard.cardNumber}`);
        setBarcodeInput('');
        loadGiftCards(); // Reload to show the card
        return;
      }
    } catch (error) {
      console.error('Error fetching gift card:', error);
    }

    toast.error('Gift card not found');
    setBarcodeInput('');
  };

  const filteredCards = giftCards.filter(card =>
    card.cardNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    card.issuedTo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    card.issuedEmail?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
        <CardHeader className="bg-gradient-to-r from-emerald-50 to-pink-50 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-pink-500">
                <Gift className="h-5 w-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">Gift Cards</CardTitle>
                <CardDescription>Create and manage gift cards</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/pos/settings/gift-cards-coupons">
                <Button variant="outline" size="sm" className="h-8 px-2">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-emerald-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700 text-white shadow-lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Gift Card
                  </Button>
                </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Gift Card</DialogTitle>
                  <DialogDescription>Create a new gift card for your customers</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold">Amount *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                      required
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Card Number (Optional - Auto-generated if empty)</Label>
                    <Input
                      value={formData.cardNumber}
                      onChange={(e) => setFormData({ ...formData, cardNumber: e.target.value })}
                      placeholder="GC-..."
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">PIN (Optional - Auto-generated if empty)</Label>
                    <Input
                      type="password"
                      value={formData.pin}
                      onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                      placeholder="4-digit PIN"
                      maxLength={4}
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Issued To</Label>
                    <Input
                      value={formData.issuedTo}
                      onChange={(e) => setFormData({ ...formData, issuedTo: e.target.value })}
                      placeholder="Customer name"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Email (to send gift card)</Label>
                    <Input
                      type="email"
                      value={formData.issuedEmail}
                      onChange={(e) => setFormData({ ...formData, issuedEmail: e.target.value })}
                      placeholder="customer@example.com"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Phone</Label>
                    <Input
                      type="tel"
                      value={formData.issuedPhone}
                      onChange={(e) => setFormData({ ...formData, issuedPhone: e.target.value })}
                      placeholder="+1 234-567-8900"
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Expiry Date (Optional)</Label>
                    <Input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold">Notes</Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Additional notes"
                      rows={3}
                      className="mt-2"
                    />
                  </div>
                  <Button onClick={handleCreate} disabled={loading} className="w-full sm:w-auto min-h-[48px] sm:min-h-[48px] md:min-h-[52px] bg-gradient-to-r from-emerald-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700 text-sm sm:text-base">
                    {loading ? 'Creating...' : 'Create Gift Card'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="mb-6 space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 h-4 w-4 text-muted-foreground pointer-events-none md:hidden" />
              <Input
                placeholder="Search gift cards..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background pr-4 pl-10 md:pl-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Scan gift card barcode..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleBarcodeScan(barcodeInput);
                  }
                }}
                className="flex-1 w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
              <BarcodeScanner
                onScan={handleBarcodeScan}
                buttonText="Scan"
                buttonVariant="outline"
                buttonSize="default"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading gift cards...</p>
              </div>
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="p-4 rounded-full bg-gradient-to-br from-emerald-100 to-pink-100 mb-4">
                <Gift className="h-12 w-12 text-emerald-600" />
              </div>
              <p className="text-lg font-semibold text-gray-900 mb-2">No gift cards found</p>
              <p className="text-sm text-muted-foreground">Create your first gift card to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCards.map((card) => (
                <Card key={card.id} className="border-2 hover:border-emerald-300 transition-all hover:shadow-lg">
                  <CardContent className="p-5">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-pink-500">
                            <Gift className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <div className="font-bold text-lg text-gray-900">{card.cardNumber}</div>
                            <Badge 
                              variant={card.status === 'active' ? 'default' : 'secondary'}
                              className="mt-1"
                            >
                              {card.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(card.cardNumber, card.id!)}
                            className="h-8 w-8 p-0"
                          >
                            {copiedCard === card.id ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSendEmail(card)}
                            className="h-8 w-8 p-0"
                            title={card.issuedEmail ? `Send to ${card.issuedEmail}` : 'Send via email'}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2 pt-2 border-t">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <DollarSign className="h-4 w-4" />
                            <span>Amount</span>
                          </div>
                          <span className="font-bold text-lg text-green-600">${card.amount.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <CreditCard className="h-4 w-4" />
                            <span>Balance</span>
                          </div>
                          <span className="font-semibold text-gray-900">${card.balance.toFixed(2)}</span>
                        </div>
                        {card.issuedTo && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <User className="h-4 w-4" />
                            <span>{card.issuedTo}</span>
                          </div>
                        )}
                        {card.issuedPhone && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Phone className="h-4 w-4" />
                            <span>{card.issuedPhone}</span>
                          </div>
                        )}
                        {card.expiryDate && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Calendar className="h-4 w-4" />
                            <span>Expires: {new Date(card.expiryDate).toLocaleDateString()}</span>
                          </div>
                        )}
                        <div className="pt-3 border-t mt-3">
                          <div className="text-xs font-semibold text-gray-700 mb-2">Barcode & QR Code:</div>
                          <div className="flex flex-col items-center gap-3">
                            <img 
                              src={`https://barcode.tec-it.com/barcode.ashx?data=${encodeURIComponent(card.cardNumber)}&code=Code128&dpi=96&dataseparator=`}
                              alt="Gift Card Barcode"
                              className="h-12 w-full max-w-[250px] object-contain bg-white p-2 rounded border"
                            />
                            <div className="p-2 bg-white rounded border">
                              <QRCodeSVG
                                value={card.cardNumber}
                                size={100}
                                level="M"
                                includeMargin={true}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Send Email Dialog */}
      <Dialog open={sendEmailDialog.open} onOpenChange={(open) => setSendEmailDialog({ open, card: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Gift Card via Email</DialogTitle>
            <DialogDescription>
              {sendEmailDialog.card?.issuedEmail 
                ? `Send gift card to ${sendEmailDialog.card.issuedEmail} or enter a different email`
                : 'Enter the email address to send the gift card to'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-semibold">Email Address</Label>
              <Input
                type="email"
                placeholder={sendEmailDialog.card?.issuedEmail || "customer@example.com"}
                value={emailInput || sendEmailDialog.card?.issuedEmail || ''}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
              />
            </div>
            {sendEmailDialog.card && (
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="text-sm space-y-1">
                  <div className="font-semibold text-gray-900">Gift Card Details:</div>
                  <div className="text-gray-600">Card Number: <span className="font-mono">{sendEmailDialog.card.cardNumber}</span></div>
                  <div className="text-gray-600">Amount: <span className="font-semibold text-green-600">${sendEmailDialog.card.amount.toFixed(2)}</span></div>
                  <div className="text-gray-600">Balance: <span className="font-semibold">${sendEmailDialog.card.balance.toFixed(2)}</span></div>
                </div>
              </div>
            )}
            <Button
              onClick={() => sendEmailDialog.card && handleSendEmail(sendEmailDialog.card, emailInput || undefined)}
              className="w-full h-12 bg-gradient-to-r from-emerald-600 to-pink-600 hover:from-emerald-700 hover:to-pink-700"
            >
              <Mail className="h-4 w-4 mr-3" />
              Send Gift Card
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
