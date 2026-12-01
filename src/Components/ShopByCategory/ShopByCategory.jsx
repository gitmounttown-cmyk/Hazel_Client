import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import defaultImage from "../../../public/defaultimage.png"; // Import the default image

import "./ShopByCategory.css";

// Shared category cache
let categoryCache = null;
let categoryCacheTime = 0;

const CATEGORY_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const clearCategoryCache = () => {
  categoryCache = null;
  categoryCacheTime = 0;
};

const ShopByCategory = () => {
  const [categories, setCategories] = useState(
    categoryCache || []
  );

  const [loading, setLoading] = useState(
    !categoryCache ||
    Date.now() - categoryCacheTime >= CATEGORY_CACHE_DURATION
  );

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      // Use valid cached categories
      if (
        categoryCache &&
        Date.now() - categoryCacheTime < CATEGORY_CACHE_DURATION
      ) {
        setCategories(categoryCache);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const response = await axiosInstance.get("/categories/all");

        const rawData = response.data.data || response.data;

        if (Array.isArray(rawData)) {
          const baseUrl =
            import.meta.env.VITE_UPLOAD_URL ||
            "http://localhost:5004";

          const sortedData = [...rawData].sort(
            (a, b) =>
              (a.displayOrder || 0) - (b.displayOrder || 0)
          );

          const formattedData = sortedData.map((cat) => {
            const imageUrl = cat.imageURL?.startsWith("http")
              ? cat.imageURL
              : `${baseUrl}${cat.imageURL || ""}`;

            return {
              ...cat,
              image: imageUrl,
            };
          });

          categoryCache = formattedData;
          categoryCacheTime = Date.now();

          if (isMounted) {
            setCategories(formattedData);
          }
        }
      } catch (error) {
        console.error(
          "Error fetching categories:",
          error.message
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCategoryClick = (catId) => {
    navigate(`/shop?categoryId=${catId}`);
  };

  return (
    <section className="shop-category-section">
      <h2 className="section-heading">Shop By Category</h2>

      {loading && categories.length === 0 ? (
        <div className="category-grid-viewport">
          <div className="category-grid-track">
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="category-card category-skeleton" key={index}>
                <div className="category-img-container skeleton-image" />
                <div className="category-details">
                  <div className="skeleton-title" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="category-grid-viewport">
          <div className="category-grid-track">
            {categories.map((cat, index) => (
              <div
                key={cat._id || index}
                className="category-card"
                onClick={() => handleCategoryClick(cat._id)}
                style={{ cursor: "pointer" }}
              >
                <div className="category-img-container">
                  <img
                    src={cat.image || defaultImage}
                    alt={cat.name || "Shop category"}
                    className={`category-img category-img-${index}`}
                    loading={index < 2 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = defaultImage;
                    }}
                  />
                </div>

                <div className="category-details">
                  <div className="category-header-row">
                    <h3 className="category-title" title={cat.name}>
                      {cat.name}
                    </h3>
                    <span className="category-prints">
                      {cat.prints}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default ShopByCategory;
