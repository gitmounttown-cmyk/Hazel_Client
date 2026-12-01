import { useState, useEffect, useCallback, useRef } from "react";
import API from "../../services/api";
import { useNavigate, useLocation } from "react-router-dom";
import "./Shop.css";
import {
  addToWishlist,
  checkWishlist,
  removeWishlistItem,
  getWishlist,
} from "../../Services/wishlistService";
import { isUserLoggedIn } from "../../utils/auth";
import toast from "react-hot-toast";
import Loader from "../../Components/Loader/Loader";
import { updateNavbarCounts } from "../../utils/navbarCounts";
import { lockBodyScroll } from "../../utils/scrollLock";

const STATIC_FILTER_GROUPS = [
  {
    key: "size",
    label: "Size",
    type: "checkbox",
    options: [
      { value: "S", label: "S" },
      { value: "M", label: "M" },
      { value: "L", label: "L" },
      { value: "XL", label: "XL" },
      { value: "XXL", label: "XXL" },
      { value: "3XL", label: "3XL" },
    ],
  },
  {
    key: "fabric",
    label: "Fabric",
    type: "checkbox",
    options: [
      { value: "Pure Cambric Cotton", label: "Pure Cambric Cotton" },
      { value: "Pure Cotton Flex", label: "Pure Cotton Flex" },
      { value: "Pure Cotton", label: "Pure Cotton" },
      { value: "Alpine", label: "Alpine" },
      { value: "Rayon", label: "Rayon" },
    ],
  },
  {
    key: "price_sort",
    label: "Price",
    type: "checkbox",
    options: [
      { value: "price_low", label: "Price: Low to High" },
      { value: "price_high", label: "Price: High to Low" },
    ],
  },
  {
    key: "sleeve",
    label: "Sleeve Style",
    type: "checkbox",
    options: [
      { value: "Puff Sleeve", label: "Puff Sleeve" },
      { value: "Ruched Sleeve", label: "Ruched Sleeve" },
    ],
  },
];

const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "rating", label: "Rating" },
];

const PAGE_SIZE = 24;
const BACKEND_BASE_URL =
  import.meta.env.VITE_UPLOAD_URL || "http://localhost:5004";

  // Product cache shared between useShopData instances
const productCache = new Map();

const CACHE_DURATION = 30 * 1000; // 30 seconds

export const clearShopProductCache = () => {
  productCache.clear();
};

function useShopData() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialSubCat = searchParams.get("subCategoryId");
  const initialCategory = searchParams.get("categoryId");

  const [stagedFilters, setStagedFilters] = useState(() => {
    const initial = {};
    if (initialSubCat) initial.subCategoryId = [initialSubCat];
    if (initialCategory) initial.category = [initialCategory];
    return initial;
  });

  const [activeFilters, setActiveFilters] = useState(() => {
    const initial = {};
    if (initialSubCat) initial.subCategoryId = [initialSubCat];
    if (initialCategory) initial.category = [initialCategory];
    return initial;
  });

  const [sort, setSort] = useState("recommended");
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingAPI, setLoadingAPI] = useState(false);
  const [error, setError] = useState(null);

  // useEffect(() => {
  //   const params = new URLSearchParams(location.search);
  //   const subCat = params.get("subCategoryId");
  //   const cat = params.get("categoryId");

  //   const newFilters = {
  //     subCategoryId: subCat ? [subCat] : undefined,
  //     category: cat ? [cat] : undefined,
  //   };

  //   setStagedFilters((prev) => ({ ...prev, ...newFilters }));
  //   setActiveFilters((prev) => ({ ...prev, ...newFilters }));
  //   setPage(1);
  // }, [location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const subCat = params.get("subCategoryId");
    const cat = params.get("categoryId");

    setStagedFilters((prev) => {
      const next = { ...prev };

      if (subCat) {
        next.subCategoryId = [subCat];
      } else {
        delete next.subCategoryId;
      }

      if (cat) {
        next.category = [cat];
      } else {
        delete next.category;
      }

      return JSON.stringify(prev) === JSON.stringify(next)
        ? prev
        : next;
    });

    setActiveFilters((prev) => {
      const next = { ...prev };

      if (subCat) {
        next.subCategoryId = [subCat];
      } else {
        delete next.subCategoryId;
      }

      if (cat) {
        next.category = [cat];
      } else {
        delete next.category;
      }

      return JSON.stringify(prev) === JSON.stringify(next)
        ? prev
        : next;
    });

    setPage((prev) => (prev === 1 ? prev : 1));
  }, [location.search]);

const fetchProductsFromBackend = useCallback(
  async (appliedFilters, currentSort, currentPage, signal) => {
    const params = new URLSearchParams();

    params.append("page", currentPage);
    params.append("limit", PAGE_SIZE);

    if (appliedFilters.subCategoryId?.[0]) {
      params.append("subCategoryId", appliedFilters.subCategoryId[0]);
    }

    if (appliedFilters.category?.[0]) {
      params.append("categoryId", appliedFilters.category[0]);
    }

    if (appliedFilters.size?.length > 0) {
      params.append("size", appliedFilters.size.join(","));
    }

    if (appliedFilters.fabric?.length > 0) {
      params.append("fabric", appliedFilters.fabric.join(","));
    }

    if (appliedFilters.sleeve?.length > 0) {
      params.append("sleeve", appliedFilters.sleeve.join(","));
    }

    let effectiveSort = currentSort;

    if (appliedFilters.price_sort?.[0]) {
      effectiveSort = appliedFilters.price_sort[0];
    }

    params.append("sort", effectiveSort);

    // Unique cache key for each filter/sort/page combination
    const cacheKey = params.toString();

    try {
      setError(null);

      // Check cache first
      const cached = productCache.get(cacheKey);

      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setProducts(cached.products);
        setTotal(cached.total);
        setLoading(false);
        setLoadingAPI(false);
        return;
      }

      setLoading(true);
      setLoadingAPI(true);

      const response = await API.get(
        `/products/all?${params.toString()}`,
        { signal }
      );

      const rawData =
        response.data?.data ||
        response.data?.products ||
        [];

      const activeProducts = Array.isArray(rawData)
        ? rawData.filter((p) => p.isActive)
        : [];

      const totalCount =
        response.data?.total ||
        response.data?.totalProducts ||
        activeProducts.length;

      const formatted = activeProducts.map((item, idx) => {
        const firstVariant = item.variants?.[0] || {};

        const thumbnailVariant =
          item.variants?.find((v) => v.thumbnailId) ||
          firstVariant;

        const rawImage =
          thumbnailVariant.media?.find(
            (m) => m._id === thumbnailVariant.thumbnailId
          )?.imageURL ||
          thumbnailVariant.media?.[0]?.imageURL ||
          "";

        const imageUrl = rawImage.startsWith("http")
          ? rawImage
          : `${BACKEND_BASE_URL}${rawImage}`;

        const allVariantSizes = [];
        const allVariantFabrics = [];
        const allVariantSleeves = [];

        if (Array.isArray(item.variants)) {
          item.variants.forEach((variant) => {
            if (variant.fabric) {
              allVariantFabrics.push(variant.fabric);
            }

            if (variant.sleeveStyle) {
              allVariantSleeves.push(variant.sleeveStyle);
            }

            if (Array.isArray(variant.sizes)) {
              variant.sizes.forEach((size) => {
                if (size.size) {
                  allVariantSizes.push(size.size);
                }
              });
            }

            if (variant.size) {
              allVariantSizes.push(variant.size);
            }
          });
        }

        return {
          id: item._id || idx,
          name: item.name || "Exclusive Item",
          subtitle: firstVariant.fabric
            ? `${firstVariant.fabric} Hand Block Print`
            : "Cambric Cotton • Hand Block Print",
          rating: item.rating || 4.2,
          price: Number(firstVariant.price || item.price || 1299),
          discountPrice: Number(firstVariant.discountPrice || 0),
          image: rawImage ? imageUrl : "",
          categoryId:
            item.categoryId?._id || item.categoryId || null,
          sizes: [...new Set(allVariantSizes)],
          fabrics: [...new Set(allVariantFabrics)],
          sleeves: [...new Set(allVariantSleeves)],
        };
      });

      // Save successful response in cache
      productCache.set(cacheKey, {
        products: formatted,
        total: totalCount,
        timestamp: Date.now(),
      });

      setProducts(formatted);
      setTotal(totalCount);

    } catch (err) {
      // Ignore cancelled requests
      if (
        err.name === "CanceledError" ||
        err.code === "ERR_CANCELED"
      ) {
        return;
      }

      console.error("Product fetching error:", err);

      setError("Failed to load products from server.");

    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setLoadingAPI(false);
      }
    }
  },
  []
);


  // useEffect(() => {
  //   fetchProductsFromBackend(activeFilters, sort, page);
  // }, [activeFilters, sort, page, fetchProductsFromBackend]);


// useEffect(() => {
//   const fetchProducts = async () => {
//     setLoading(true);
//     setLoadingAPI(true);

//     try {
//       await fetchProductsFromBackend(activeFilters, sort, page);
//     } catch (error) {
//       console.error("Error fetching products:", error);
//     } finally {
//       setLoading(false);
//       setLoadingAPI(false);
//     }
//   };

//   fetchProducts();
// }, [activeFilters, sort, page, fetchProductsFromBackend]);


  useEffect(() => {
    const controller = new AbortController();

    fetchProductsFromBackend(
      activeFilters,
      sort,
      page,
      controller.signal
    );

    return () => {
      controller.abort();
    };
  }, [
    activeFilters,
    sort,
    page,
    fetchProductsFromBackend,
  ]);


  const toggleStagedCheckbox = useCallback((key, value) => {
    setStagedFilters((prev) => {
      const currentList = prev[key] || [];
      if (key === "price_sort") {
        return { ...prev, [key]: currentList.includes(value) ? [] : [value] };
      }
      if (currentList.includes(value)) {
        const updated = currentList.filter((item) => item !== value);
        return updated.length > 0
          ? { ...prev, [key]: updated }
          : { ...prev, [key]: undefined };
      } else {
        return { ...prev, [key]: [...currentList, value] };
      }
    });
  }, []);

  const applyFilters = useCallback(() => {
    setPage(1);
    setActiveFilters({ ...stagedFilters });
  }, [stagedFilters]);

  const clearAll = useCallback(() => {
    setStagedFilters({});
    setActiveFilters({});
    setPage(1);
  }, []);

  return {
    filterGroups: STATIC_FILTER_GROUPS,
    stagedFilters,
    activeFilters,
    sort,
    setSort,
    page,
    setPage,
    products,
    total,
    loading,
    error,
    toggleStagedCheckbox,
    applyFilters,
    clearAll,
    loadingAPI,
  };
}

function FilterGroup({ group, filters, onToggleCheckbox }) {
  const [open, setOpen] = useState(true);

  if (!group.options || group.options.length === 0) return null;

  return (
    <div className="filter-group">
      <button
        className="filter-group-header"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{group.label}</span>
        <span className={`chevron ${open ? "chevron-open" : ""}`}>⌄</span>
      </button>

      {open && (
        <div className="filter-group-body">
          {group.type === "checkbox" &&
            group.options.map((opt) => {
              const checked = filters[group.key]?.includes(opt.value) || false;

              return (
                <label key={opt.value} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheckbox(group.key, opt.value)}
                    className="checkbox-input"
                  />
                  <span className="checkbox-label">{opt.label}</span>
                </label>
              );
            })}
        </div>
      )}
    </div>
  );
}

function Sidebar({
  filterGroups,
  filters,
  onToggleCheckbox,
  onApplyFilters,
  onClearAll,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={onCloseMobile} />
      )}
      <aside className={`sidebar ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
        <div className="sidebar-scroll">
          <div className="sidebar-title-block">
            <div className="title-header-row">
              <h2 className="sidebar-title">Filters</h2>
            </div>
            <button
              className="sidebar-close-mobile"
              onClick={onCloseMobile}
              aria-label="Close filters"
            >
              ✕
            </button>
          </div>

          {filterGroups.map((group) => (
            <FilterGroup
              key={group.key}
              group={group}
              filters={filters}
              onToggleCheckbox={onToggleCheckbox}
            />
          ))}

          <div
            style={{
              display: "flex",
              gap: "10px",
              marginTop: "24px",
              paddingBottom: "16px",
            }}
          >
            <button
              onClick={onClearAll}
              style={{
                flex: 1,
                backgroundColor: "#F1CB62",
                color: "black",
                border: "none",
                padding: "10px",
                borderRadius: "6px",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
                letterSpacing: "1px",
              }}
            >
              Remove All
            </button>

            <button
              className="apply-filter-btn"
              onClick={() => {
                onApplyFilters();
                if (mobileOpen && onCloseMobile) onCloseMobile();
              }}
              style={{
                flex: 1,
                backgroundColor: "#F1CB62",
                color: "black",
                border: "none",
                padding: "10px",
                borderRadius: "6px",
                fontWeight: "700",
                fontSize: "12px",
                cursor: "pointer",
                letterSpacing: "1px",
              }}
            >
              Apply
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

// function ProductCard({ product, navigate, wishlistStatus }) {
//   console.log("ProductCard rwishlistStatus:", wishlistStatus);
//   console.log("Rendering ProductCard for product:", product);
//   const [imgError, setImgError] = useState(false);
//   const [isWishlisted, setIsWishlisted] = useState(false);
//   const [wishlistLoading, setWishlistLoading] = useState(false);


//   const handleWishlist = async () => {
//     if (!product?.id || wishlistLoading) return;
//     // if (!isUserLoggedIn()) {
//     //   toast.error("Please log in to manage your wishlist.");
//     //   navigate("/login");
//     //   return;
//     // }

//     try {
//       setWishlistLoading(true);
//       if (isWishlisted) {
//         await removeWishlistItem(product.id);
//         setIsWishlisted(false);
//       } else {
//         await addToWishlist({ productId: product.id });
//         setIsWishlisted(true);
//       }
//     } catch (err) {
//       if (err?.response?.status === 409) {
//         setIsWishlisted(true);
//       }
//     } finally {
//       setWishlistLoading(false);
//     }
//   };

//   return (
//     <div className="card" onClick={() => navigate(`/product/${product.id}`)}>
//       <div className="card-image">
//         {product.image && !imgError ? (
//           <img
//             src={product.image}
//             alt={product.name}
//             className="card-img-content"
//             onError={() => setImgError(true)}
//           />
//         ) : (
//           <div className="card-no-image">No Image Available</div>
//         )}

//         <button
//           type="button"
//           className={`wishlist-btn ${isWishlisted ? "wishlisted" : ""}`}
//           aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
//           onClick={(e) => {
//             e.stopPropagation();
//             handleWishlist();
//           }}
//           disabled={wishlistLoading}
//         >
//           {isWishlisted ? "♥" : "♡"}
//         </button>
//       </div>

//       <div className="card-body">
//         <p className="card-name" title={product?.name}>
//           {product.name}
//         </p>
//         <p className="card-subtitle" title={product?.subtitle}>
//           {product.subtitle}
//         </p>
//         <p className="card-rating" title={`Rating: ${product.rating}`}>
//           {product.rating} ★
//         </p>
//         <div className="card-price">
//           {product.discountPrice > 0 ? (
//             <>
//               <span className="discount-price">
//                 ₹{product.discountPrice.toLocaleString("en-IN")}
//               </span>
//               <span className="original-price">
//                 ₹{product.price?.toLocaleString("en-IN")}
//               </span>
//             </>
//           ) : (
//             <span className="regular-price">
//               ₹{product.price?.toLocaleString("en-IN")}
//             </span>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

function ProductCard({ product, navigate, wishlistStatus }) {
  console.log("ProductCard wishlistStatus:", wishlistStatus);
  console.log("Rendering ProductCard for product:", product);

  const [imgError, setImgError] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // ------------------------------------------------------
  // SET WISHLIST STATUS FROM PARENT
  // ------------------------------------------------------

  useEffect(() => {
    const productId = String(product?.id);

    setIsWishlisted(!!wishlistStatus?.[productId]);
  }, [product?.id, wishlistStatus]);

  // ------------------------------------------------------
  // WISHLIST
  // ------------------------------------------------------

  const handleWishlist = async () => {
    if (!product?.id || wishlistLoading) return;

    try {
      setWishlistLoading(true);

      if (isWishlisted) {
        await removeWishlistItem(product.id).then((res) => {
          // console.log("Remove wishlist response:", res);
          const wishlistCount = res?.data?.wishlistCount || 0;
          toast.success("Removed from wishlist!");
          updateNavbarCounts({
            wishlistCount: wishlistCount,
          });
        });

        setIsWishlisted(false);
      } else {
        await addToWishlist({
          productId: product.id,
        }).then((res) => {
          // console.log("Wishlist response:", res);
          const wishlistCount = res?.data?.wishlistCount || 0;
          toast.success("Added to wishlist!");
          updateNavbarCounts({
            wishlistCount: wishlistCount,
          });
        });

        setIsWishlisted(true);
      }
    } catch (err) {
      console.error("Wishlist error:", err);

      if (err?.response?.status === 409) {
        setIsWishlisted(true);
      }
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <div
      className="card"
      onClick={() => navigate(`/product/${product.id}`)}
    >
      <div className="card-image">
        {product.image && !imgError ? (
          <img
            src={product.image}
            alt={product.name}
            className="card-img-content"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="card-no-image">
            No Image Available
          </div>
        )}

        <button
          type="button"
          className={`wishlist-btn ${
            isWishlisted ? "wishlisted" : ""
          }`}
          aria-label={
            isWishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          onClick={(e) => {
            e.stopPropagation();
            handleWishlist();
          }}
          disabled={wishlistLoading}
        >
          {isWishlisted ? "♥" : "♡"}
        </button>
      </div>

      <div className="card-body">
        <p className="card-name" title={product?.name}>
          {product.name}
        </p>

        <p className="card-subtitle" title={product?.subtitle}>
          {product.subtitle}
        </p>

        <p
          className="card-rating"
          title={`Rating: ${product.rating}`}
        >
          {product.rating} ★
        </p>

        <div className="card-price">
          {product.discountPrice > 0 ? (
            <>
              <span className="discount-price">
                ₹{product.discountPrice.toLocaleString("en-IN")}
              </span>

              <span className="original-price">
                ₹{product.price?.toLocaleString("en-IN")}
              </span>
            </>
          ) : (
            <span className="regular-price">
              ₹{product.price?.toLocaleString("en-IN")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductGrid({
  products,
  total,
  loading,
  error,
  sort,
  setSort,
  page,
  setPage,
  onOpenMobileFilters,
  navigate,
  wishlistStatus,
}) {
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  const mainRef = useRef(null);

useEffect(() => {
  document.body.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
}, [page]);

  return (
    <main className="main" ref={mainRef}>
      {/* <div className="main-scroll"> */}
        <div className="sort-bar">
          <button className="mobile-filter-btn" onClick={onOpenMobileFilters}>
            Filters
          </button>
          <span className="results-count">
            Showing {products.length} of {total} styles
          </span>
          <select
            className="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="error-text">{error}</p>}

        <div className="grid">
          {products.length === 0 && !loading && (
            <p className="no-results-text">
              No styles found for the selected filters.
            </p>
          )}
          {products.map((p) => (
            <ProductCard key={p.id} product={p} navigate={navigate} wishlistStatus={wishlistStatus} />
          ))}
        </div>

        {loading && <p className="loading-text">Loading styles from server…</p>}

        {!loading && totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "16px",
              marginTop: "40px",
              marginBottom: "20px",
              paddingBottom: "20px",
              borderTop: "1px solid rgba(90, 24, 39, 0.1)",
              paddingTop: "24px",
            }}
          >
            <button
              onClick={() => {
                setPage((prev) => Math.max(prev - 1, 1));
                // const mainScroll = document.querySelector(".main-scroll");
                // if (mainScroll) mainScroll.scrollTop = 0;
              }}
              disabled={page === 1}
              style={{
                padding: "8px 16px",
                backgroundColor: page === 1 ? "#f0f0f0" : "#F1CB62",
                color: page === 1 ? "#aaa" : "black",
                border: "none",
                borderRadius: "6px",
                cursor: page === 1 ? "not-allowed" : "pointer",
                fontWeight: "700",
                fontSize: "13px",
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: "14px", fontWeight: "700", color: "black" }}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => {
                setPage((prev) => Math.min(prev + 1, totalPages));
                // const mainScroll = document.querySelector(".main-scroll");
                // if (mainScroll) mainScroll.scrollTop = 0;
              }}
              disabled={page >= totalPages}
              style={{
                padding: "8px 16px",
                backgroundColor: page >= totalPages ? "#f0f0f0" : "#F1CB62",
                color: page >= totalPages ? "#aaa" : "black",
                border: "none",
                borderRadius: "6px",
                cursor: page >= totalPages ? "not-allowed" : "pointer",
                fontWeight: "700",
                fontSize: "13px",
              }}
            >
              Next
            </button>
          </div>
        )}
      {/* </div> */}
    </main>
  );
}

export default function ShopPage() {
  const {
    filterGroups,
    stagedFilters,
    activeFilters,
    sort,
    setSort,
    page,
    setPage,
    products,
    total,
    loading,
    error,
    toggleStagedCheckbox,
    applyFilters,
    clearAll,
    loadingAPI,
  } = useShopData();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [wishlistStatus, setWishlistStatus] = useState({}); // { productId: true/false }
  const navigate = useNavigate();
  const shopRef = useRef(null);

  //fetch all wishlist items
  // Fetch all wishlist
    const fetchAllWishlist = async () => {
    try {
      const response = await getWishlist();
  
      console.log("Fetched wishlist:", response);
  
      const wishlistItems = response.data?.wishlist?.items || [];
  
      console.log("Wishlist items:", wishlistItems);
  
      const wishlistSet = new Set(
        wishlistItems.map((item) =>
          String(
            item?.product?._id ||
            item?.product?.id ||
            item?.product
          )
        )
      );
  
      console.log("Wishlist product IDs:", wishlistSet);
  
      // Set does not have map()
      const wishlistStatus = Object.fromEntries(
        [...wishlistSet].map((id) => [id, true])
      );
  
      setWishlistStatus((prev) => ({
        ...prev,
        ...wishlistStatus,
      }));

      // Update the navbar counts after fetching the wishlist
      const wishlistCount = wishlistItems.length || 0;
      updateNavbarCounts({
        wishlistCount: wishlistCount,
      });
    } catch (error) {
      console.error("Error fetching wishlist:", error);
    }
  };
  
  useEffect(() => {
    fetchAllWishlist();
  }, []);



useEffect(() => {
  if (!mobileFiltersOpen) return;

  return lockBodyScroll();
}, [mobileFiltersOpen]);
// console.log({
//   inline: document.body.style.overflow,
//   computed: getComputedStyle(document.body).overflow,
//   htmlInline: document.documentElement.style.overflow,
//   htmlComputed: getComputedStyle(document.documentElement).overflow,
// });

  return (
    <div className="shop-page">
      <Loader show={loadingAPI} />
      <div ref={shopRef} className="shop-body">
        <Sidebar
          filterGroups={filterGroups}
          filters={stagedFilters}
          onToggleCheckbox={toggleStagedCheckbox}
          onApplyFilters={applyFilters}
          onClearAll={clearAll}
          mobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
        />
        <ProductGrid
          products={products}
          total={total}
          loading={loading}
          error={error}
          sort={sort}
          setSort={setSort}
          page={page}
          setPage={setPage}
          onOpenMobileFilters={() => setMobileFiltersOpen(true)}
          navigate={navigate}
          wishlistStatus={wishlistStatus}
        />
      </div>
    </div>
  );
}

