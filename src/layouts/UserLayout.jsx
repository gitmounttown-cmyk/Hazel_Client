import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../Components/Navbar/Navbar"; // adjust path
import Footer from "../Components/Footer/Footer";
import ScrollToTop from "../Components/ScrollToTop";

const UserLayout = () => {
  return (
    <div className="user-layout">
      <Navbar />

      <ScrollToTop />

      <main className="user-main-content">
        <Suspense
          fallback={
            <div className="route-loading">
              Loading page...
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
};

export default UserLayout;
