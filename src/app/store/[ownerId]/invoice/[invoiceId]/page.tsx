'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Loader2, FileText, Building2, Mail, Phone, MapPin, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export default function StoreInvoicePage() {
    const params = useParams();
    const { ownerId, invoiceId } = params;
    const [invoice, setInvoice] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInvoice = async () => {
            if (!invoiceId || !ownerId) return;

            try {
                let actualOwnerId = ownerId as string;
                
                // Try to resolve slug if it's not a UID
                if (actualOwnerId.length < 20) {
                    try {
                        const productPageModule = await import('@/services/productPageService');
                        const service = productPageModule.default;
                        const resolvedId = await service.getUserIdByShopSlug(actualOwnerId);
                        if (resolvedId) {
                            actualOwnerId = resolvedId;
                        }
                    } catch (e) {
                        console.warn('Error resolving ownerId slug:', e);
                    }
                }

                // Fetch from the owner's subcollection
                const invoiceDoc = await getDoc(doc(db, 'users', actualOwnerId, 'invoices', invoiceId as string));
                if (invoiceDoc.exists()) {
                    setInvoice({ id: invoiceDoc.id, ...invoiceDoc.data() });
                }
            } catch (error) {
                console.error('Error fetching invoice:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchInvoice();
    }, [invoiceId]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!invoice) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
                <FileText className="h-16 w-16 text-muted-foreground mb-4" />
                <h1 className="text-2xl font-bold mb-2">Invoice Not Found</h1>
                <p className="text-muted-foreground text-center">We couldn't find the invoice you're looking for.</p>
            </div>
        );
    }

    const formatDate = (date: any) => {
        if (!date) return 'N/A';
        try {
            // Handle Firestore Timestamp
            if (date.toDate && typeof date.toDate === 'function') {
                return date.toDate().toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                });
            }
            // Handle ISO string or date object
            return new Date(date).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            });
        } catch (e) {
            console.error('Error formatting date:', e);
            return 'Invalid Date';
        }
    };

    return (
        <div className="min-h-screen bg-background py-12 px-4">
            <div className="max-w-4xl mx-auto">
                <Card>
                    <CardHeader className="border-b bg-muted/30">
                        <div className="flex justify-between items-start">
                            <div>
                                <h1 className="text-3xl font-bold mb-2">INVOICE</h1>
                                <p className="text-sm text-muted-foreground">Invoice #{invoice.invoiceNumber}</p>
                            </div>
                            <div className="text-right">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium bg-primary/10 text-primary">
                                    {invoice.status === 'paid' ? '✓ Paid' : 'Unpaid'}
                                </div>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-8 space-y-8">
                        {/* Invoice Details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-3">Bill To</h3>
                                <div className="space-y-2">
                                    <p className="font-semibold text-lg">{invoice.clientName}</p>
                                    {invoice.companyName && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Building2 className="h-4 w-4" />
                                            {invoice.companyName}
                                        </div>
                                    )}
                                    {invoice.clientEmail && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Mail className="h-4 w-4" />
                                            {invoice.clientEmail}
                                        </div>
                                    )}
                                    {invoice.clientPhone && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Phone className="h-4 w-4" />
                                            {invoice.clientPhone}
                                        </div>
                                    )}
                                    {invoice.clientAddress && (
                                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                                            <MapPin className="h-4 w-4 mt-0.5" />
                                            <span>{invoice.clientAddress}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Invoice Date</h3>
                                    <div className="flex items-center gap-2">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        <p>{formatDate(invoice.issueDate || invoice.createdAt)}</p>
                                    </div>
                                </div>
                                {invoice.dueDate && (
                                    <div>
                                        <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Due Date</h3>
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-muted-foreground" />
                                            <p>{formatDate(invoice.dueDate)}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Items Table */}
                        <div>
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-4">Items</h3>
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full">
                                    <thead className="bg-muted/50">
                                        <tr>
                                            <th className="text-left p-4 font-semibold">Description</th>
                                            <th className="text-right p-4 font-semibold">Qty</th>
                                            <th className="text-right p-4 font-semibold">Price</th>
                                            <th className="text-right p-4 font-semibold">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {invoice.items?.map((item: any, idx: number) => (
                                            <tr key={idx}>
                                                <td className="p-4">{item.description}</td>
                                                <td className="p-4 text-right">{item.quantity}</td>
                                                <td className="p-4 text-right">${item.price?.toFixed(2)}</td>
                                                <td className="p-4 text-right font-semibold">${item.total?.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Totals */}
                        <div className="flex justify-end">
                            <div className="w-full md:w-1/2 space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>${invoice.subtotal?.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-lg font-bold pt-3 border-t">
                                    <span>Total</span>
                                    <span className="text-primary">${invoice.total?.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Notes */}
                        {invoice.notes && (
                            <div className="pt-6 border-t">
                                <h3 className="text-sm font-semibold text-muted-foreground uppercase mb-2">Notes</h3>
                                <p className="text-sm text-muted-foreground">{invoice.notes}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
