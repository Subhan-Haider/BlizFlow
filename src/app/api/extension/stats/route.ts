import { NextRequest, NextResponse } from 'next/server';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';

// Lazy initialization - only when needed, not during build
// Firebase Admin is not needed for this route, we use client SDK

export async function POST(request: NextRequest) {
  try {
    // Verify token from extension
    const { userId, token } = await request.json();
    
    if (!userId || !token) {
      return NextResponse.json(
        { success: false, error: 'Missing userId or token' },
        { status: 401 }
      );
    }
    
    // Verify token (simplified - in production, verify JWT)
    // For now, we'll trust the userId from the extension
    
    // Get user's stats
    const invoicesRef = collection(db, 'users', userId, 'invoices');
    const clientsRef = collection(db, 'users', userId, 'clients');
    
    const [invoicesSnapshot, clientsSnapshot] = await Promise.all([
      getDocs(invoicesRef),
      getDocs(clientsRef)
    ]);
    
    const invoices = invoicesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const clients = clientsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Calculate stats
    const stats = {
      invoices: invoices.length,
      clients: clients.length,
      revenue: invoices
        .filter((inv: any) => inv.status === 'paid')
        .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0),
      pending: invoices
        .filter((inv: any) => inv.status === 'sent' || inv.status === 'pending')
        .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0),
    };
    
    return NextResponse.json({ success: true, ...stats });
  } catch (error: any) {
    console.error('Error fetching extension stats:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}

