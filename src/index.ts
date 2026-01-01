// src/index.ts
import './config/env'; // Load environment config first - trigger restart 4
import { connectDB } from './config/database';
import express from 'express';
import { ApolloServer } from 'apollo-server-express';
import { JSONScalar } from './schemas/scalars/JSON.scalar';
// Authentication
import { authTypeDefs } from './schemas/auth/Auth.schema';
import { authResolvers } from './resolvers/auth/Auth.resolvers';
import { getUser, Context } from './middleware/auth';
import { validateEmailConfig } from './config/email';

// RBAC
import { rbacTypeDefs } from './schemas/rbac/RBAC.schema';
import { rbacResolvers } from './resolvers/rbac/RBAC.resolvers';
import { permissionService } from './rbac/services/PermissionService';

// Schemas and resolvers
import { carTypeDefs } from './schemas/cars/Car.schema';
import { carResolvers } from './resolvers/cars/Car.resolvers';
import { carRequestTypeDefs } from './schemas/cars/CarRequest.schema';
import { carRequestResolvers } from './resolvers/cars/CarRequest.resolvers';

import { hotelTypeDefs } from './schemas/hotels/Hotel.schema';
import { hotelResolvers } from './resolvers/hotels/Hotel.resolvers';
import { hotelRequestTypeDefs } from './schemas/hotels/HotelRequest.schema';
import { hotelRequestResolvers } from './resolvers/hotels/HotelRequest.resolvers';

import { tourTypeDefs } from './schemas/tours/Tour.schema';
import { tourResolvers } from './resolvers/tours/Tour.resolvers';
import { tourRequestTypeDefs } from './schemas/tours/TourRequest.schema';
import { tourRequestResolvers } from './resolvers/tours/TourRequest.resolvers';

import { transferTypeDefs } from './schemas/transfers/Transfer.schema';
import { transferResolvers } from './resolvers/transfers/Transfer.resolvers';
import { transferRequestTypeDefs } from './schemas/transfers/TransferRequest.schema';
import { transferRequestResolvers } from './resolvers/transfers/TransferRequest.resolvers';

import { propertyTypeDefs } from './schemas/properties/Property.schema';
import { propertyResolvers } from './resolvers/properties/Property.resolvers';
import { propertyRequestTypeDefs } from './schemas/properties/PropertyRequest.schema';
import { propertyRequestResolvers } from './resolvers/properties/PropertyRequest.resolvers';

import { adminTypeDefs } from './schemas/admin/Admin.schema';
import { adminResolvers } from './resolvers/admin/Admin.resolvers';

import { searchTypeDefs } from './schemas/search/Search.schema';
import { searchResolvers } from './resolvers/search/Search.resolvers';

import { notificationTypeDefs } from './schemas/Notification.schema';
import { notificationResolvers } from './resolvers/Notification.resolvers';

import { supportTypeDefs } from './schemas/Support.schema';
import { supportResolvers } from './resolvers/Support.resolver';

const app = express();

// Create Apollo Server
const server = new ApolloServer({
  typeDefs: [
    authTypeDefs,
    rbacTypeDefs,
    searchTypeDefs,
    notificationTypeDefs,
    carTypeDefs,
    carRequestTypeDefs,
    hotelTypeDefs,
    hotelRequestTypeDefs,
    tourTypeDefs,
    tourRequestTypeDefs,
    transferTypeDefs,
    transferRequestTypeDefs,
    propertyTypeDefs,
    propertyRequestTypeDefs,
    adminTypeDefs,
    supportTypeDefs
  ],
  resolvers: [
    authResolvers,
    rbacResolvers,
    searchResolvers,
    notificationResolvers,
    carResolvers,
    carRequestResolvers,
    hotelResolvers,
    hotelRequestResolvers,
    tourResolvers,
    tourRequestResolvers,
    transferResolvers,
    transferRequestResolvers,
    propertyResolvers,
    propertyRequestResolvers,
    adminResolvers,
    supportResolvers,
    {
      JSON: JSONScalar,
    },
  ],
  context: async ({ req }): Promise<Context> => {
    const authHeader = req.headers.authorization || '';
    const user = await getUser(authHeader);
    return {
      user: user || undefined,
      token: authHeader.replace('Bearer ', '') || undefined
    };
  },
  introspection: true,
  formatError: (error) => {
    console.error('❌ GraphQL Error:', error.message);
    if (process.env.NODE_ENV === 'production') {
      return {
        message: 'An error occurred',
        extensions: {
          code: error.extensions?.code || 'INTERNAL_SERVER_ERROR'
        }
      };
    }
    return error;
  }
});

// Start server function for local and serverless
let isInitialized = false;
const prepareServer = async () => {
  if (isInitialized) return;
  
  await server.start();
  server.applyMiddleware({ 
    app: app as any, 
    path: '/graphql',
    cors: {
      origin: true,
      credentials: true
    }
  });

  // Basic home route
  app.get('/', (req, res) => {
    res.json({ message: 'HappySonsTour API is running' });
  });

  await connectDB();
  await permissionService.initializeDefaultRoles();
  validateEmailConfig();
  
  isInitialized = true;
};

// Start standalone server only if not on Vercel
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  prepareServer().then(() => {
    const port = process.env.PORT || 3300;
    app.listen(port, () => {
      console.log(`\n🚀 Server Ready at http://localhost:${port}/graphql`);
    });
  }).catch(error => {
    console.error('❌ Server Startup Error:', error);
  });
}

// Vercel handler
export default async (req: any, res: any) => {
  await prepareServer();
  return app(req, res);
};
