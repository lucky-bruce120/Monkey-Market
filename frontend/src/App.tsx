import { Route, Routes } from 'react-router-dom';
import { Layout, ProtectedRoute } from '@/components/Layout';
import Home from '@/pages/Home';
import { BestSellers, CategoryPage, Featured, FlashDeals, NewArrivals, SearchPage, Shop } from '@/pages/Catalog';
import ProductDetail from '@/pages/ProductDetail';
import CartPage from '@/pages/Cart';
import { CheckoutWithElements } from '@/pages/Checkout';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, SellerRegisterPage, VerifyEmailPage } from '@/pages/Auth';
import { MessagesPage, NotificationsPage, OrderDetailPage, OrdersPage, ProfilePage, TrackOrderPage, WishlistPage } from '@/pages/Customer';
import { CmsPageRoute, ContactPage, NotFoundPage } from '@/pages/Content';
import { StorefrontPage } from '@/pages/Storefront';
import { AdminBrands, AdminCategories, AdminCoupons, AdminLayout, AdminLogs, AdminOverview, AdminProducts, AdminPromotions, AdminRefunds, AdminReports, AdminSellers, AdminSettings, AdminUsers } from '@/pages/AdminDashboard';
import { SellerCustomers, SellerInventory, SellerLayout, SellerOrders, SellerOverview, SellerPayouts, SellerProducts, SellerPromotions, SellerReviews, SellerStoreSettings, SellerTransactions } from '@/pages/SellerDashboard';

const sellerRoles = ['SELLER', 'ADMIN', 'SUPER_ADMIN'];
const adminRoles = ['ADMIN', 'SUPER_ADMIN'];
const customerRoles = ['CUSTOMER'];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="category/:slug" element={<CategoryPage />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="store/:slug" element={<StorefrontPage />} />
        <Route path="flash-deals" element={<FlashDeals />} />
        <Route path="best-sellers" element={<BestSellers />} />
        <Route path="new-arrivals" element={<NewArrivals />} />
        <Route path="featured" element={<Featured />} />
        <Route path="cart" element={<CartPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="register/seller" element={<SellerRegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />

        <Route path="about" element={<CmsPageRoute slug="about" />} />
        <Route path="help" element={<CmsPageRoute slug="help" />} />
        <Route path="return-refund" element={<CmsPageRoute slug="return-refund" />} />
        <Route path="privacy" element={<CmsPageRoute slug="privacy" />} />
        <Route path="terms" element={<CmsPageRoute slug="terms" />} />
        <Route path="contact" element={<ContactPage />} />

        <Route path="checkout" element={<ProtectedRoute roles={customerRoles}><CheckoutWithElements /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute roles={customerRoles}><ProfilePage /></ProtectedRoute>} />
        <Route path="orders" element={<ProtectedRoute roles={customerRoles}><OrdersPage /></ProtectedRoute>} />
        <Route path="orders/:id" element={<ProtectedRoute roles={customerRoles}><OrderDetailPage /></ProtectedRoute>} />
        <Route path="track-order/:id" element={<ProtectedRoute roles={customerRoles}><TrackOrderPage /></ProtectedRoute>} />
        <Route path="wishlist" element={<ProtectedRoute roles={customerRoles}><WishlistPage /></ProtectedRoute>} />
        <Route path="notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="messages" element={<ProtectedRoute roles={['CUSTOMER']}><MessagesPage /></ProtectedRoute>} />

        <Route path="seller" element={<ProtectedRoute roles={sellerRoles}><SellerLayout /></ProtectedRoute>}>
          <Route index element={<SellerOverview />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="inventory" element={<SellerInventory />} />
          <Route path="payouts" element={<SellerPayouts />} />
          <Route path="promotions" element={<SellerPromotions />} />
          <Route path="reviews" element={<SellerReviews />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="customers" element={<SellerCustomers />} />
          <Route path="transactions" element={<SellerTransactions />} />
          <Route path="store" element={<SellerStoreSettings />} />
        </Route>

        <Route path="admin" element={<ProtectedRoute roles={adminRoles}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="sellers" element={<AdminSellers />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="brands" element={<AdminBrands />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="promotions" element={<AdminPromotions />} />
          <Route path="refunds" element={<AdminRefunds />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="logs" element={<AdminLogs />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
