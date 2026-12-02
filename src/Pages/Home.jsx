import { lazy, Suspense } from "react";
import Loader from "../Components/Loader/Loader";
import Hero from "../components/Hero/Hero";
import ShopByCategory from "../components/ShopByCategory/ShopByCategory";
const TrendingProducts = lazy(() => import("../components/TrendingProducts/TrendingProducts"));
// import FestivalBanner from "../components/FestivalBanner/FestivalBanner";
const NewArrivals = lazy(() => import("../components/NewArrivals/NewArrivals"));
const Videos = lazy(() => import("../Components/Videos/Videos"));
// import DailyUsageBanner from "../Components/DailyUsageBanner/DailyUsageBanner";
const Home = () => {
  return (
    <>
      {/* <Loader /> */}
      <Hero />
      <ShopByCategory />
      <Suspense fallback={<Loader show={true} />}>
      <Videos />
      {/* <TrendingProducts /> */}
      {/* <DailyUsageBanner /> */}
      <NewArrivals />
      {/* <FestivalBanner /> */}
      </Suspense>
    </>
  );
};

export default Home;
