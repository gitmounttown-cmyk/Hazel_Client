
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import "./CategoryProducts.css";

const BACKEND_BASE_URL =
  import.meta.env.VITE_UPLOAD_URL || "http://localhost:5004";

// Cache products separately for each category
const categoryProductCache = new Map();

const CACHE_DURATION = 5 * 60 * 1000;
const PRODUCT_LIMIT = 4;

const CategoryProducts = ({ category }) => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!category?._id) return;

    const controller = new AbortController();

    const fetchCategoryProducts = async () => {
      const categoryId = category._id;
      const cached = categoryProductCache.get(categoryId);

      if (
        cached &&
        Date.now() - cached.timestamp < CACHE_DURATION
      ) {
        setProducts(cached.products);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const params = new URLSearchParams({
          page: "1",
          limit: String(PRODUCT_LIMIT),
          categoryId,
          sort: "recommended",
        });

        const response = await axiosInstance.get(
          `/products/all?${params.toString()}`,
          { signal: controller.signal }
        );

        const rawData =
          response.data?.data ||
          response.data?.products ||
          [];

        const formatted = (Array.isArray(rawData) ? rawData : [])
          .filter((item) => item.isActive)
          .map((item) => {
            const firstVariant = item.variants?.[0] || {};

            const thumbnailVariant =
              item.variants?.find((v) => v.thumbnailId) ||
              firstVariant;

            const rawImage =
              thumbnailVariant.media?.find(
                (media) =>
                  media._id === thumbnailVariant.thumbnailId
              )?.imageURL ||
              thumbnailVariant.media?.[0]?.imageURL ||
              "";

            const image = rawImage
              ? rawImage.startsWith("http")
                ? rawImage
                : `${BACKEND_BASE_URL}${rawImage}`
              : "";

            return {
              id: item._id,
              name: item.name || "Exclusive Item",
              subtitle: firstVariant.fabric || "",
              rating: item.rating || 0,
              price: Number(firstVariant.price || item.price || 0),
              discountPrice: Number(firstVariant.discountPrice || 0),
              image,
            };
          });

        if (!controller.signal.aborted) {
          categoryProductCache.set(categoryId, {
            products: formatted,
            timestamp: Date.now(),
          });

          setProducts(formatted);
        }
      } catch (error) {
        if (
          error.name !== "CanceledError" &&
          error.code !== "ERR_CANCELED"
        ) {
          console.error(
            `Failed to fetch ${category.name} products:`,
            error
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCategoryProducts();

    return () => controller.abort();
  }, [category?._id, category?.name]);

  if (!loading && products.length === 0) {
    return null;
  }

  return (
    <section className="category-products-section">
      <div className="category-products-header">
        <h2>{category.name}</h2>

        <button
          type="button"
          onClick={() =>
            navigate(`/shop?categoryId=${category._id}`)
          }
        >
          View All <span>→</span>
        </button>
      </div>

      <div className="category-products-grid">
        {loading
          ? Array.from({ length: PRODUCT_LIMIT }).map((_, index) => (
              <div
                className="category-product-skeleton"
                key={index}
              >
                <div className="category-product-skeleton-image" />
                <div className="category-product-skeleton-line" />
                <div className="category-product-skeleton-line short" />
              </div>
            ))
          : products.map((product) => (
              <article
                className="category-product-card"
                key={product.id}
                onClick={() =>
                  navigate(`/product/${product.id}`)
                }
              >
                <div className="category-product-image">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="category-product-no-image">
                      No Image Available
                    </div>
                  )}
                </div>

                <div className="category-product-info">
                  <h3 title={product.name}>{product.name}</h3>

                  {product.subtitle && (
                    <p>{product.subtitle}</p>
                  )}

                  {product.rating > 0 && (
                    <span className="category-product-rating">
                      {product.rating} ★
                    </span>
                  )}

                  <div className="category-product-price">
                    {product.discountPrice > 0 ? (
                      <>
                        <strong>
                          ₹{product.discountPrice.toLocaleString("en-IN")}
                        </strong>
                        <del>
                          ₹{product.price.toLocaleString("en-IN")}
                        </del>
                      </>
                    ) : (
                      <strong>
                        ₹{product.price.toLocaleString("en-IN")}
                      </strong>
                    )}
                  </div>
                </div>
              </article>
            ))}
      </div>
    </section>
  );
};

export default CategoryProducts;
