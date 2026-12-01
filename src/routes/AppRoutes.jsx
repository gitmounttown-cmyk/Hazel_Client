import React, { lazy, Suspense} from "react";
import { Routes, Route, BrowserRouter } from "react-router-dom";

// Keep shared layouts and routing components loaded normally
import AdminLayout from "../components/admin/Layout/AdminLayout";
import UserLayout from "../layouts/UserLayout";
import ProtectedRoute from "./ProtectedRoute";
import VisitorTracker from "../Components/Visitors/VisitorTracker";
import ScrollToTopButton from "../Pages/ScrolltoTopButton/ScrolltoTopButton";

// ========================================
// USER PAGES - LAZY LOADING
// ========================================
const Home = lazy(()=> import ("../Pages/Home"));
const Shop = lazy(()=> import ("../pages/Shop/Shop"));
const Productpreview = lazy(()=> import("../pages/Product/productpreview/Productpreview"));
const About = lazy(()=> import("../Pages/About/About"));
const Contact = lazy(()=> import("../pages/Contact/Contact"));
const Cartpage = lazy(()=> import ("../pages/Cart/Cartpage"));
const Wishlist = lazy(() => import("../pages/Wishlist/Wishlist"));
const Checkout = lazy(() => import("../Pages/Payment/Checkout"));

const AccountOverview = lazy(() => 
  import("../Components/AccountOverview/AccountOverview")
);

const OrderConfirmation = lazy(() => 
  import("../Pages/OrderConfirmation/OrderConfirmation")
);

const OrderFailure = lazy(() => 
  import("../Pages/OrderFailure/OrderFailure")
);

const OrderTracking = lazy(() => 
  import("../Pages/OrderTracking/OrderTracking")
);

const Terms = lazy(() => 
  import("../Pages/TermsandConditions/Terms")
);

const PrivacyPolicy = lazy(()=>
  import("../Pages/PrivacyPolicy/PrivacyPolicy")
);

// ========================================
// AUTH PAGES - LAZY LOADING
// ========================================
const Login = lazy(() => import("../Pages/auth/Login"));
const VerifyOTP = lazy(() => import("../Pages/auth/VerifyOTP"));
const AdminLogin = lazy(() => import("../Pages/admin/auth/adminLogin")); // Import the CustomerList component

// ========================================
// ADMIN PAGES - LAZY LOADING
// ========================================

const Dashboard =lazy(() => import("../pages/admin/dashboard/Dashboard"));
const CategoryList = lazy(() => import("../pages/admin/catalog/categories/CategoryList"));
const SubCategoryList = lazy(() => import("../pages/admin/catalog/subCategory/SubCategoryList"));
const BrandList = lazy(() => import("../pages/admin/catalog/brands/BrandList"));
const LengthList = lazy(() => import("../pages/admin/catalog/product-length/LengthList"));
// import NeckPatternList from "../pages/admin/catalog/neck-patterns/NeckPatternList";
const ProductList = lazy(() => import("../pages/admin/catalog/products/ProductList"));
const ProductVariantList = lazy(() => import("../pages/admin/catalog/productVariant/ProductVariant"));
const SizeList = lazy(() => import("../pages/admin/catalog/size/SizeList"));
const ColorList = lazy(() => import("../pages/admin/catalog/color/Colorlist"));
const SizeChartList = lazy(() => import("../pages/admin/catalog/sizechart/SizeChartList"));

const Payment = lazy(() => import("../Pages/admin/payments/Payment"));
const Order = lazy(() => import("../Pages/admin/orders/Order"));
const Banner = lazy(() => import("../Pages/admin/banners/Banner"));
const Profile = lazy(() => import("../Pages/admin/profile/Profile"));
const CouponList = lazy(() => import("../Components/admin/coupons/CouponList"));
const NewArrival = lazy(() => import("../Pages/admin/newarrival/NewArrival"));
const Address = lazy(() => import("../Pages/admin/address/Address"));
const Review = lazy(() => import("../Pages/admin/review/Review"));
const AdminTrendingProducts = lazy(() => import("../Pages/admin/admintrendingproducts/admintrendingproducts"));
const AdminHero = lazy(() => import("../Pages/admin/hero/AdminHero"));
const Inventory = lazy(() => import("../Pages/admin/Inventory/Inventory"));
// Import your AccountOverview page component
 // Adjust the import path if needed
const Video = lazy(() => import("../Pages/admin/videos/Video"));


const LoaderPage = lazy(() => import("../../src/Components/Loader/Loader"));
const VisitorList = lazy(() => import("../Components/Visitors/VisitorList"));
const CustomerList = lazy(() => import("../Pages/admin/customers/customers")); // Import the CustomerList component

// ========================================
// APP ROUTES
// ========================================

const AppRoutes = () => {
  return (
    <BrowserRouter>
    <VisitorTracker />

    {/* Show fallback while a route's JS chunk loads */}
      <Suspense
        fallback={
          <div className="route-loading">
            Loading...
          </div>
        }
      >
      <Routes>
        {/* USER LAYOUT ROUTES */}
        <Route element={<UserLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />

          <Route path="/product" element={<Productpreview />} />
          <Route path="/About" element={<About />} />

          {/* Added User Account Overview Route */}
          <Route element={<ProtectedRoute role="user" />}>
            <Route path="/account" element={<AccountOverview />} />
          </Route>

          <Route path="/product/:id" element={<Productpreview />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cartpage" element={<Cartpage />} />
          <Route path="/Wishlist" element={<Wishlist />} />
          <Route path="/about" element={<About />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-confirmation" element={<OrderConfirmation />} />
          <Route
            path="/order-confirmation/:orderId"
            element={<OrderConfirmation />}
          />
          <Route path="/loader" element={<LoaderPage show />} />

          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-condition" element={<Terms />} />

          {/* ORDER FAILURE ROUTES */}
          <Route path="/order-failed" element={<OrderFailure />} />
          <Route path="/order-failed/:orderId" element={<OrderFailure />} />
         <Route path="/track-order" element={<OrderTracking />} />
        </Route>

        {/* =================================
          AUTH ROUTES
      ================================= */}

        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />

        {/* =================================
          ADMIN ROUTES
      ================================= */}
        <Route element={<ProtectedRoute role="admin" />}>
          <Route element={<AdminLayout />}>

            <Route path="/admin/dashboard" element={<Dashboard />} />
            <Route path="/admin/catalog/categories" element={<CategoryList />} />
            <Route
              path="/admin/catalog/subcategories"
              element={<SubCategoryList />}
            />
            <Route path="/admin/catalog/brands" element={<BrandList />} />
            <Route
              path="/admin/catalog/product-length"
              element={<LengthList />}
            />
            <Route path="/admin/catalog/products" element={<ProductList />} />
            <Route
              path="/admin/catalog/product-variants"
              element={<ProductVariantList />}
            />
            <Route path="/admin/catalog/size" element={<SizeList />} />
            <Route path="/admin/catalog/size-chart" element={<SizeChartList />} />
            <Route path="/admin/catalog/size-charts" element={<SizeChartList />} />
            <Route path="/admin/catalog/colors" element={<ColorList />} />

            {/* add more admin routes here, all under this same AdminLayout wrapper */}
            <Route path="/admin/coupons" element={<CouponList />} />
            <Route path="/admin/payments" element={<Payment />} />
            <Route path="/admin/orders" element={<Order />} />
            <Route path="/admin/banners" element={<Banner />} />

            <Route path="/admin/newArrivals" element={<NewArrival />} />
            <Route path="/admin/addresses" element={<Address />} />
            <Route path="/admin/reviews" element={<Review />} />
            <Route path="/admin/hero-slider" element={<AdminHero />} />
            <Route path="/admin/myprofile" element={<Profile />} />
            <Route
              path="/admin/trending-products"
              element={<AdminTrendingProducts />}
            />
            <Route path="/admin/videos" element={<Video />} />
            <Route path="/admin/inventory" element={<Inventory />} />
            <Route path="/admin/visitors" element={<VisitorList />} />
            <Route path="/admin/customers" element={<CustomerList />} />
          </Route>
        </Route>
      </Routes>
      </Suspense>
      <ScrollToTopButton />
    </BrowserRouter>
  );
};

export default AppRoutes;
