// scripts/rbac-migration.ts
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { permissionService } from '../rbac/services/PermissionService';
import { roleService } from '../rbac/services/RoleService';
import { User } from '../models/User.model';
import { UserRole } from '../rbac/models/UserRole.model';

dotenv.config();

async function migrateRBAC() {
  console.log('🚀 Starting RBAC Migration...');
  
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/your-db');
    console.log('✅ Connected to database');
    
    // Initialize default roles
    await permissionService.initializeDefaultRoles();
    console.log('✅ Default roles created');
    
    // Assign default role to existing users
    const defaultRole = await roleService.getRoleByName('client');
    
    if (defaultRole) {
      const users = await User.find({}).select('_id');
      console.log(`📊 Found ${users.length} users to migrate`);
      
      let migrated = 0;
      for (const user of users) {
        try {
          // Check if user already has a role
          const existingRole = await UserRole.findOne({ userId: user._id });
          
          if (!existingRole) {
            await roleService.assignRole(
              user._id.toString(), 
              defaultRole.id!,
              'system'
            );
            migrated++;
          }
        } catch (error) {
          console.error(`⚠️ Failed to migrate user ${user._id}:`, error instanceof Error ? error.message : String(error));
        }
      }
      
      console.log(`✅ Migrated ${migrated} users to default role`);
    }
    
    console.log('🎉 RBAC Migration Complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateRBAC();