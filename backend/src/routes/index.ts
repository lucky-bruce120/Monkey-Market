import { Router } from 'express';
import { adminRoutes } from './admin.routes.js';
import { authRoutes } from './auth.routes.js';
import { cartRoutes } from './cart.routes.js';
import { catalogRoutes } from './catalog.routes.js';
import { miscRoutes } from './misc.routes.js';
import { orderRoutes } from './order.routes.js';
import { paymentRoutes, webhookRoutes } from './payment.routes.js';
import { sellerRoutes } from './seller.routes.js';
import { userRoutes } from './user.routes.js';

export const apiRoutes = Router();
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/catalog', catalogRoutes);
apiRoutes.use('/cart', cartRoutes);
apiRoutes.use('/orders', orderRoutes);
apiRoutes.use('/seller', sellerRoutes);
apiRoutes.use('/admin', adminRoutes);
apiRoutes.use('/payments', paymentRoutes);
apiRoutes.use('/user', userRoutes);
apiRoutes.use('/', miscRoutes);

export { webhookRoutes };
