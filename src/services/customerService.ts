/**
 * Customer Service
 * Handles customer/client data retrieval for survey email selection
 */

import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import roleService from './roleService';

export interface Customer {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    company?: string;
    address?: string;
}

class CustomerService {
    private readonly COLLECTION = 'clients';

    /**
     * Resolve the effective owner ID for a user.
     * If the user is staff, returns their owner's ID.
     * Otherwise returns their own ID.
     */
    private async resolveOwnerId(userId: string): Promise<string> {
        try {
            const ownerId = await roleService.getOwnerId(userId);
            return ownerId || userId;
        } catch (error) {
            console.error('Error resolving owner ID:', error);
            return userId;
        }
    }

    /**
   * Get all customers for a user
   */
    async getCustomers(userId: string): Promise<Customer[]> {
        try {
            const ownerId = await this.resolveOwnerId(userId);
            console.log('Loading customers for userId:', userId, 'resolved to ownerId:', ownerId);

            // Clients are stored as subcollection: users/{ownerId}/clients
            const customersRef = collection(db, 'users', ownerId, 'clients');
            const customersQuery = query(
                customersRef,
                orderBy('name', 'asc'),
                limit(500)
            );

            const snapshot = await getDocs(customersQuery);

            console.log('Loaded customers count:', snapshot.docs.length);

            return snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    name: data.name || data.clientName || 'Unnamed Customer',
                    email: data.email || data.clientEmail || '',
                    phone: data.phone || data.clientPhone || '',
                    company: data.company || data.companyName || '',
                    address: data.address || '',
                } as Customer;
            }).filter(customer => customer.email); // Only return customers with email addresses
        } catch (error: any) {
            console.error('Error getting customers:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);
            return [];
        }
    }

    /**
     * Search customers by name, email, or company
     */
    async searchCustomers(userId: string, searchQuery: string): Promise<Customer[]> {
        try {
            const allCustomers = await this.getCustomers(userId);

            if (!searchQuery || searchQuery.trim() === '') {
                return allCustomers;
            }

            const query = searchQuery.toLowerCase().trim();

            return allCustomers.filter(customer =>
                customer.name.toLowerCase().includes(query) ||
                customer.email?.toLowerCase().includes(query) ||
                customer.company?.toLowerCase().includes(query)
            );
        } catch (error) {
            console.error('Error searching customers:', error);
            return [];
        }
    }
}

const customerService = new CustomerService();
export default customerService;
