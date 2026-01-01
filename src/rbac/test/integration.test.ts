// src/rbac/test/integration.test.ts
import mongoose from 'mongoose';
import { permissionService } from '../services/PermissionService';
import { roleService } from '../services/RoleService';
import { Role } from '../models/Role.model';
import { UserRole } from '../models/UserRole.model';

describe('RBAC Integration', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/test');
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections
    await Role.deleteMany({});
    await UserRole.deleteMany({});
  });

  test('should initialize default roles', async () => {
    await permissionService.initializeDefaultRoles();
    
    const roles = await Role.find({});
    expect(roles).toHaveLength(5); // super_admin, admin, agent, client, guest
    
    const superAdmin = await Role.findOne({ name: 'super_admin' });
    expect(superAdmin?.isSystem).toBe(true);
    
    const client = await Role.findOne({ name: 'client' });
    expect(client?.isDefault).toBe(true);
  });

  test('should check permissions correctly', async () => {
    // Create test user and role
    const testUserId = new mongoose.Types.ObjectId().toString();
    const testRole = await roleService.createRole({
      name: 'test_role',
      description: 'Test role',
      permissions: [
        { resource: 'car', action: 'read' },
        { resource: 'car', action: 'create' }
      ]
    });

    await roleService.assignRole(testUserId, testRole.id!, 'system');
    
    // Test permissions
    const canReadCars = await permissionService.can(testUserId, 'read', 'car');
    expect(canReadCars).toBe(true);
    
    const canDeleteCars = await permissionService.can(testUserId, 'delete', 'car');
    expect(canDeleteCars).toBe(false);
  });
});