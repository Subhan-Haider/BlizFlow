import features from '../featureManagementService';
import { workspaceIdentity } from '../roleService';

jest.mock('../superAdminService', () => ({ isSuperAdmin: async (uid: string) => uid === 'root' }));

test.each(['owner', 'staff', 'admin', 'user', 'customer', undefined])(
  '%s accounts use their own workspace and can invoice without assigned permissions',
  async role => {
    const account = workspaceIdentity('me', { role, ownerId: 'other' });
    expect(account.workspaceId).toBe('me');
    expect(account.role).toBe(role === 'customer' ? 'customer' : 'user');
    expect(account.storeId).toBe(role === 'customer' ? 'other' : null);
    expect(account.isSuperAdmin).toBe(false);
    expect(await features.hasFeatureAccess('me', 'invoices')).toBe(true);
    expect(await features.hasFeatureAccess('me', 'admin')).toBe(false);
  }
);

test('only super admins get administration access', async () => {
  expect(workspaceIdentity('root', { isSuperAdmin: true }).role).toBe('super_admin');
  expect(workspaceIdentity('root', { role: 'super_admin' }).isSuperAdmin).toBe(true);
  expect(await features.hasFeatureAccess('root', 'admin')).toBe(true);
  expect(await features.hasFeatureAccess('', 'invoices')).toBe(false);
});
