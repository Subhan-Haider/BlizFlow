import features from '../featureManagementService';
import roles from '../roleService';

jest.mock('firebase/firestore', () => ({ doc: jest.fn(), getDoc: jest.fn() }));
jest.mock('../superAdminService', () => ({ isSuperAdmin: async () => false }));
jest.mock('../permissionService', () => ({
  getUserPermissions: async () => ({ permissions: ['clients', 'reports'], deniedPermissions: ['reports'] }),
}));

afterEach(() => jest.restoreAllMocks());

test('workspace permissions and admin restrictions still apply', async () => {
  const role = jest.spyOn(roles, 'getUserRole').mockResolvedValue('owner');
  expect(await features.hasFeatureAccess('owner', 'crm')).toBe(true);
  expect(await features.hasFeatureAccess('owner', 'admin')).toBe(false);
  role.mockResolvedValue('staff');
  expect(await features.hasFeatureAccess('staff', 'clients')).toBe(true);
  expect(await features.hasFeatureAccess('staff', 'reports')).toBe(false);
  expect(await features.hasFeatureAccess('staff', 'crm')).toBe(false);
});
