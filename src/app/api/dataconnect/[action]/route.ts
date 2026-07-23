import { NextResponse } from 'next/server';
import { adminApp } from '@/lib/firebase-admin';
import { getDataConnect } from 'firebase-admin/data-connect';
import { connectorConfig } from '@/dataconnect-admin-generated';
import { 
  listProducts, 
  listOrdersForCustomer, 
  createCustomer, 
  updateProductStock 
} from '@/dataconnect-admin-generated';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  if (!adminApp) {
    return NextResponse.json(
      { success: false, error: 'Firebase Admin SDK is not initialized' },
      { status: 500 }
    );
  }

  try {
    // Initialize Data Connect client using the Admin App
    const dc = getDataConnect(connectorConfig, adminApp);
    const resolvedParams = await params;
    const action = resolvedParams.action;
    let variables = {};
    
    try {
      const body = await request.json();
      if (body) variables = body;
    } catch (e) {
      // Body might be empty
    }

    let result;

    // Route to the appropriate Data Connect generated function
    switch (action) {
      case 'listProducts':
        result = await listProducts(dc);
        break;
      case 'listOrdersForCustomer':
        result = await listOrdersForCustomer(dc, variables as any);
        break;
      case 'createCustomer':
        result = await createCustomer(dc, variables as any);
        break;
      case 'updateProductStock':
        result = await updateProductStock(dc, variables as any);
        break;
      default:
        return NextResponse.json(
          { success: false, error: `Unknown Data Connect action: ${action}` },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: result.data
    });

  } catch (error: any) {
    console.error(`Data Connect API Error:`, error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
