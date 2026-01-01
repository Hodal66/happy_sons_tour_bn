import mongoose from 'mongoose';
import { User } from '../models/User.model';
import 'dotenv/config';

async function migrateRoles() {
  try {
    const uri = process.env.MONGODB_URI || process.env.DATABASE_CONNECTION_STRING;
    if (!uri) {
      throw new Error('MONGODB_URI is not defined');
    }

    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB for migration');

    // 1. Update 'user' -> 'USER'
    const userResult = await User.updateMany(
      { role: 'user' },
      { $set: { role: 'USER' } }
    );
    console.log(`✅ Migrated ${userResult.modifiedCount} 'user' roles to 'USER'`);

    // 2. Update 'agent' -> 'AGENT'
    const agentResult = await User.updateMany(
      { role: 'agent' },
      { $set: { role: 'AGENT' } }
    );
    console.log(`✅ Migrated ${agentResult.modifiedCount} 'agent' roles to 'AGENT'`);

    // 3. Update 'admin' -> 'ADMIN'
    const adminResult = await User.updateMany(
      { role: 'admin' },
      { $set: { role: 'ADMIN' } }
    );
    console.log(`✅ Migrated ${adminResult.modifiedCount} 'admin' roles to 'ADMIN'`);

    // 4. Update 'super_admin' -> 'ADMIN'
    const superAdminResult = await User.updateMany(
      { role: 'super_admin' },
      { $set: { role: 'ADMIN' } }
    );
    console.log(`✅ Migrated ${superAdminResult.modifiedCount} 'super_admin' roles to 'ADMIN'`);

    console.log('🎉 Role migration completed successfully');
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

migrateRoles();
