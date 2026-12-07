import { useState, useEffect, lazy, Suspense } from "react";
import Loader from "../Components/Loader/Loader";
import Hero from "../components/Hero/Hero";
import ShopByCategory from "../components/ShopByCategory/ShopByCategory";
import CategoryProducts from "../Components/CategoryProducts/CategoryProducts";
import axiosInstance from "../api/axiosInstance";
const TrendingProducts = lazy(() => import("../components/TrendingProducts/TrendingProducts"));
// import FestivalBanner from "../components/FestivalBanner/FestivalBanner";
const NewArrivals = lazy(() => import("../components/NewArrivals/NewArrivals"));
const Videos = lazy(() => import("../Components/Videos/Videos"));
// import DailyUsageBanner from "../Components/DailyUsageBanner/DailyUsageBanner";
const Home = () => {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        const response = await axiosInstance.get("/categories/all");

        const rawData = response.data?.data || response.data;

        if (isMounted && Array.isArray(rawData)) {
          const sortedCategories = [...rawData]
            .filter((category) => category.isActive !== false)
            .sort(
              (a, b) =>
                (a.displayOrder || 0) - (b.displayOrder || 0)
            );

          setCategories(sortedCategories);
        }
      } catch (error) {
        console.error("Failed to load Home categories:", error);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <>
      {/* <Loader /> */}
      <Hero />
      <ShopByCategory />

      {categories.map((category) => (
        <CategoryProducts
          key={category._id}
          category={category}
        />
      ))}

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
