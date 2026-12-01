import { useState, useEffect } from "react";
import "./NewArrivals.css";
import axiosInstance from "../../api/axiosInstance";
import { useNavigate } from "react-router-dom";
import defaultImage from "../../../public/defaultimage.png";

// Shared cache
let newArrivalsCache = null;
let newArrivalsCacheTime = 0;

const NEW_ARRIVALS_CACHE_DURATION = 5 * 60 * 1000;

export const clearNewArrivalsCache = () => {
  newArrivalsCache = null;
  newArrivalsCacheTime = 0;
};

const NewArrivals = () => {
  const [products, setProducts] = useState(
    newArrivalsCache || []
  );

  const [loading, setLoading] = useState(
    !newArrivalsCache ||
    Date.now() - newArrivalsCacheTime >=
      NEW_ARRIVALS_CACHE_DURATION
  );

  const [selectedIndex, setSelectedIndex] = useState(0);

  const navigate = useNavigate();

  const getImageUrl = (image) => {
    if (!image) return "";

    if (
      image.startsWith("http://") ||
      image.startsWith("https://")
    ) {
      return image;
    }

    const backendBaseURL = axiosInstance.defaults.baseURL
      ? axiosInstance.defaults.baseURL.replace(/\/api\/?$/, "")
      : "http://localhost:5000";

    const uploadBase = import.meta.env.VITE_UPLOAD_URL || backendBaseURL;

    return image.startsWith("/")
      ? `${uploadBase}${image}`
      : `${uploadBase}/${image}`;
  };

  const getVariantImage = (product) => {
    if (!Array.isArray(product?.variants)) return "";

    const variant = product.variants.find(
      (item) =>
        item &&
        item.isActive !== false &&
        Array.isArray(item.media) &&
        item.media.length > 0
    );

    if (!variant) return "";

    const imageMedia = variant.media.find(
      (media) =>
        media &&
        media.type === "image" &&
        media.imageURL
    );

    return imageMedia
      ? getImageUrl(imageMedia.imageURL)
      : "";
  };

  const getActiveVariant = (product) => {
    if (
      !Array.isArray(product?.variants) ||
      product.variants.length === 0
    ) {
      return null;
    }

    return (
      product.variants.find(
        (variant) =>
          variant && variant.isActive !== false
      ) || product.variants[0]
    );
  };

  // Fetch New Arrivals
  useEffect(() => {
    let isMounted = true;

    const fetchNewArrivals = async () => {
      // Use cache when available
      if (
        newArrivalsCache &&
        Date.now() - newArrivalsCacheTime <
          NEW_ARRIVALS_CACHE_DURATION
      ) {
        setProducts(newArrivalsCache);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const response = await axiosInstance.get(
          "/newArrivals/all"
        );

        if (!response.data?.success) {
          return;
        }

        const arrivals = response.data.data || [];
        const formattedProducts = [];

        arrivals.forEach((arrival) => {
          if (
            !Array.isArray(arrival.products) ||
            arrival.products.length === 0
          ) {
            return;
          }

          arrival.products.forEach((item, index) => {
            const product = item?.product || item;

            if (!product) return;

            const variant = getActiveVariant(product);

            const description =
              product.description?.itemDetails || "";

            const price =
              variant?.discountPrice !== null &&
              variant?.discountPrice !== undefined &&
              variant?.discountPrice !== 0
                ? variant.discountPrice
                : variant?.price ?? product?.price ?? 0;

            const sizes = Array.isArray(variant?.sizes)
              ? variant.sizes
                  .filter(
                    (sizeItem) =>
                      sizeItem &&
                      sizeItem.isActive !== false &&
                      sizeItem.size
                  )
                  .map((sizeItem) => sizeItem.size)
                  .join(" | ")
              : "";

            const backendImage =
              item?.image ||
              getVariantImage(product) ||
              product.imageURL;

            formattedProducts.push({
              id:
                item?._id ||
                product?._id ||
                `${arrival?._id || "arrival"}-${index}`,
              name: product.name || "New Arrival",
              description,
              rating:
                product.rating ??
                product.averageRating ??
                null,
              prints:
                variant?.prints ??
                product?.prints ??
                null,
              sizes,
              price,
              image: getImageUrl(backendImage),
              productId: product?._id || null,
            });
          });
        });

        if (isMounted) {
          newArrivalsCache = formattedProducts;
          newArrivalsCacheTime = Date.now();

          setProducts(formattedProducts);
          setSelectedIndex(0);
        }
      } catch (error) {
        console.error(
          "Failed to fetch New Arrivals:",
          error
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchNewArrivals();

    return () => {
      isMounted = false;
    };
  }, []);

  // Automatic carousel
  useEffect(() => {
    if (products.length <= 1) return;

    const interval = setInterval(() => {
      setSelectedIndex(
        (prevIndex) => (prevIndex + 1) % products.length
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [products.length]);

  if (loading && products.length === 0) {
    return (
      <section className="new-arrivals-section">
        <h2 className="new-arrivals-heading">
          Our New Arrivals
        </h2>

        <div className="new-arrivals-container new-arrivals-skeleton">
          <div className="skeleton-main-image" />
          <div className="skeleton-details">
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
            <div className="skeleton-line" />
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  const activeProduct =
    products[selectedIndex] || products[0];

  const thumbnailProducts = products
    .map((product, index) => ({
      ...product,
      originalIndex: index,
    }))
    .filter((_, index) => index !== selectedIndex)
    .slice(0, 3);

  const metaItems = [];

  if (
    activeProduct.rating !== null &&
    activeProduct.rating !== undefined &&
    activeProduct.rating !== ""
  ) {
    metaItems.push(`${activeProduct.rating} ★`);
  }

  if (activeProduct.prints) {
    metaItems.push(activeProduct.prints);
  }

  if (activeProduct.sizes) {
    metaItems.push(activeProduct.sizes);
  }

  return (
    <section className="new-arrivals-section">
      <h2 className="new-arrivals-heading">
        Our New Arrivals
      </h2>

      <div className="new-arrivals-container">
        <div className="main-feature-card">
          <div className="main-img-wrapper">
            {activeProduct.image ? (
              <img
                src={activeProduct.image}
                alt={activeProduct.name}
                className="main-feature-img"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = defaultImage;
                }}
              />
            ) : (
              <div className="no-image-placeholder">
                No Image
              </div>
            )}
          </div>
        </div>

        <div className="right-column">
          <div className="feature-details-pane">
            <span className="product-tagline">
              {activeProduct.tagline}
            </span>

            <h3 className="product-title">
              {activeProduct.name}
            </h3>

            <p className="product-desc">
              {activeProduct.description}
            </p>

            {metaItems.length > 0 && (
              <div className="product-meta">
                {metaItems.map((item, index) => (
                  <span key={`${item}-${index}`}>
                    {index > 0 && (
                      <span className="meta-dot"> • </span>
                    )}
                    {item}
                  </span>
                ))}
              </div>
            )}

            <div className="product-price">
              ₹{Number(
                activeProduct.price || 0
              ).toLocaleString("en-IN")}
            </div>

            <button
              className="shop-now-btn"
              type="button"
              onClick={() =>
                navigate(`/product/${activeProduct.productId}`)
              }
            >
              SHOP NOW
            </button>
          </div>

          <div className="thumbnail-slots-row">
            {thumbnailProducts.map((item) => (
              <div
                key={item.id}
                className="thumbnail-slot-card"
                onClick={() =>
                  setSelectedIndex(item.originalIndex)
                }
              >
                <div className="thumb-img-box">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="thumb-img"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = defaultImage;
                      }}
                    />
                  ) : (
                    <div className="no-image-placeholder">
                      No Image
                    </div>
                  )}
                </div>

                <div className="thumb-info">
                  <h4 className="thumb-title">
                    {item.name}
                  </h4>

                  <span className="thumb-price">
                    ₹{Number(
                      item.price || 0
                    ).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewArrivals;
