import { useState, useEffect, useCallback, useRef, useMemo  } from "react";
import API from "../../services/api";
import { useNavigate, useLocation } from "react-router-dom";
import "./Shop.css";
import {
  addToWishlist,
  removeWishlistItem,
  getWishlist,
} from "../../Services/wishlistService";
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
      { value: "2XL", label: "2XL" },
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
  // const [page, setPage] = useState(1);

  // Stores the complete product collection for the current filters
  const [allProducts, setAllProducts] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingAPI, setLoadingAPI] = useState(false);
  const [error, setError] = useState(null);

  // Update filters when URL category changes
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const subCat = params.get("subCategoryId");
    const category = params.get("categoryId");

    const updated = {};

    if (subCat) updated.subCategoryId = [subCat];
    if (category) updated.category = [category];

    setStagedFilters(updated);
    setActiveFilters(updated);
    // setPage(1);
  }, [location.search]);

  // Build backend query.
  // Size is intentionally excluded because size filtering is local.
  const serverQuery = useMemo(() => {
    const params = new URLSearchParams();

    if (activeFilters.subCategoryId?.[0]) {
      params.append("subCategoryId", activeFilters.subCategoryId[0]);
    }

    if (activeFilters.category?.[0]) {
      params.append("categoryId", activeFilters.category[0]);
    }

    if (activeFilters.fabric?.length > 0) {
      params.append("fabric", activeFilters.fabric.join(","));
    }

    if (activeFilters.sleeve?.length > 0) {
      params.append("sleeve", activeFilters.sleeve.join(","));
    }

    const effectiveSort =
      activeFilters.price_sort?.[0] || sort;

    params.append("sort", effectiveSort);

    return params.toString();
  }, [activeFilters, sort]);

  // Fetch all matching products in batches of PAGE_SIZE
  const fetchProductsFromBackend = useCallback(
    async (queryString, signal) => {
      const cacheKey = queryString;

      try {
        setError(null);

        // Check cache
        const cached = productCache.get(cacheKey);

        if (
          cached &&
          Date.now() - cached.timestamp < CACHE_DURATION
        ) {
          setAllProducts(cached.products);
          setLoading(false);
          setLoadingAPI(false);
          return;
        }

        setLoading(true);
        setLoadingAPI(true);

        const buildUrl = (currentPage) => {
          const separator = queryString ? "&" : "";

          return `/products/shop/all?${queryString}${separator}page=${currentPage}&limit=${PAGE_SIZE}`;
        };

        // First request
        const firstResponse = await API.get(buildUrl(1), {
          signal,
        });
        
        let rawProducts = [
          ...(firstResponse.data?.data || []),
        ];
// console.log("rawProducts:", rawProducts);
        const totalPages = Number(
          firstResponse.data?.pages || 1
        );

        // Fetch remaining pages in small batches of 3
        for (
          let startPage = 2;
          startPage <= totalPages;
          startPage += 3
        ) {
          const pageNumbers = [];

          for (
            let currentPage = startPage;
            currentPage < startPage + 3 &&
            currentPage <= totalPages;
            currentPage++
          ) {
            pageNumbers.push(currentPage);
          }

          const responses = await Promise.all(
            pageNumbers.map((currentPage) =>
              API.get(buildUrl(currentPage), { signal })
            )
          );

          responses.forEach((response) => {
            rawProducts.push(
              ...(response.data?.data || [])
            );
          });
        }

        if (signal?.aborted) return;

        // Format products
        const formatted = rawProducts.map((item, idx) => {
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
                : "", //Cambric Cotton • Hand Block Print

              rating: item.rating || 4.2,

              price: Number(
                firstVariant.price || item.price || 1299
              ),

              discountPrice: Number(
                firstVariant.discountPrice || 0
              ),

              image: rawImage ? imageUrl : "",

              categoryId:
                item.categoryId?._id ||
                item.categoryId ||
                null,

              sizes: [...new Set(allVariantSizes)],
              fabrics: [...new Set(allVariantFabrics)],
              sleeves: [...new Set(allVariantSleeves)],
            };
          });

          console.log("Formatted products:", formatted);
console.log("Formatted product count:", formatted.length);

        // Save complete collection in cache
        productCache.set(cacheKey, {
          products: formatted,
          total: formatted.length,
          timestamp: Date.now(),
        });

        setAllProducts(formatted);
      } catch (err) {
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

  // Fetch only when backend filters or sorting change.
  // Size and page changes do not trigger this effect.
  useEffect(() => {
    const controller = new AbortController();

    fetchProductsFromBackend(
      serverQuery,
      controller.signal
    );

    return () => controller.abort();
  }, [serverQuery, fetchProductsFromBackend]);

  // Filter products locally by selected sizes
  const filteredProducts = useMemo(() => {
    const selectedSizes = activeFilters.size || [];

    if (selectedSizes.length === 0) {
      return allProducts;
    }

    return allProducts.filter((product) =>
      product.sizes?.some((size) =>
        selectedSizes.includes(size)
      )
    );
  }, [allProducts, activeFilters.size]);

  // Client-side pagination: always show 24 products
  // const total = filteredProducts.length;

  // const products = useMemo(() => {
  //   const startIndex = (page - 1) * PAGE_SIZE;

  //   return filteredProducts.slice(
  //     startIndex,
  //     startIndex + PAGE_SIZE
  //   );
  // }, [filteredProducts, page]);

  // Display all filtered products without pagination
const total = filteredProducts.length;

const products = filteredProducts;

  // Sidebar checkbox handling
  const toggleStagedCheckbox = useCallback(
    (key, value) => {
      setStagedFilters((prev) => {
        const currentList = prev[key] || [];

        if (key === "price_sort") {
          return {
            ...prev,
            [key]: currentList.includes(value) ? [] : [value],
          };
        }

        if (currentList.includes(value)) {
          const updated = currentList.filter(
            (item) => item !== value
          );

          return updated.length > 0
            ? { ...prev, [key]: updated }
            : { ...prev, [key]: undefined };
        }

        return {
          ...prev,
          [key]: [...currentList, value],
        };
      });
    },
    []
  );

  // Apply sidebar filters
  const applyFilters = useCallback(() => {
    // setPage(1);
    setActiveFilters({ ...stagedFilters });
  }, [stagedFilters]);

  // Clear all filters
  const clearAll = useCallback(() => {
    setStagedFilters({});
    setActiveFilters({});
    // setPage(1);
  }, []);

  // Size buttons apply immediately without API request
  const toggleSizeFilter = useCallback((size) => {
    const updateSizes = (prev) => {
      const currentSizes = prev.size || [];

      const updatedSizes = currentSizes.includes(size)
        ? currentSizes.filter((item) => item !== size)
        : [...currentSizes, size];

      const next = { ...prev };

      if (updatedSizes.length > 0) {
        next.size = updatedSizes;
      } else {
        delete next.size;
      }

      return next;
    };

    setStagedFilters(updateSizes);
    setActiveFilters(updateSizes);
    // setPage(1);
  }, []);

  return {
    filterGroups: STATIC_FILTER_GROUPS,
    stagedFilters,
    activeFilters,
    sort,
    setSort,
    // page,
    // setPage,
    products,
    total,
    loading,
    error,
    toggleStagedCheckbox,
    applyFilters,
    clearAll,
    loadingAPI,
    toggleSizeFilter,
  };
}


function FilterGroup({ group, filters, onToggleCheckbox, open: controlledOpen, onOpenChange}) {
  const [localOpen, setLocalOpen] = useState(true);

  const open = controlledOpen ?? localOpen;

  const handleToggle = () => {
    const nextOpen = !open;
    setLocalOpen(nextOpen);

    if (onOpenChange) {
      onOpenChange(nextOpen);
    }
  };

  if (!group.options || group.options.length === 0) return null;

  return (
    <div className="filter-group">
      <button
        className="filter-group-header"
        onClick={handleToggle}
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
  sizeFilterOpen,
  onSizeFilterToggle,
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
            // <FilterGroup
            //   key={group.key}
            //   group={group}
            //   filters={filters}
            //   onToggleCheckbox={onToggleCheckbox}
            // />

                <FilterGroup
                  key={group.key}
                  group={group}
                  filters={filters}
                  onToggleCheckbox={onToggleCheckbox}
                  open={group.key === "size" ? sizeFilterOpen : undefined}
                  onOpenChange={
                    group.key === "size" ? onSizeFilterToggle : undefined
                  }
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
  onOpenMobileFilters,
  navigate,
  wishlistStatus,
  activeFilters,
  sizeOptions,
  showSizeOptions,
  onToggleSize,
}) {

  const mainRef = useRef(null);

  return (
    <main className="main" ref={mainRef}>
      {/* <div className="main-scroll"> */}
        <div className="sort-bar">
          <button className="mobile-filter-btn" onClick={onOpenMobileFilters}>
            Filters
          </button>
          <span className="results-count">
            {/* Showing {products.length} of {total} styles */}
            {total} styles available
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

        {showSizeOptions && (
  <div className="shop-size-selector">
    <span className="shop-size-title">Select Size:</span>

    <div className="shop-size-options">
      {sizeOptions.map((option) => {
        const selected = activeFilters?.size?.includes(option.value);

        return (
          <button
            key={option.value}
            type="button"
            className={`shop-size-btn ${selected ? "active" : ""}`}
            onClick={() => onToggleSize(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  </div>
)}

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
    products,
    total,
    loading,
    error,
    toggleStagedCheckbox,
    applyFilters,
    clearAll,
    loadingAPI,
    toggleSizeFilter,
  } = useShopData();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [wishlistStatus, setWishlistStatus] = useState({}); // { productId: true/false }
  const navigate = useNavigate();
  const shopRef = useRef(null);
  const [sizeFilterOpen, setSizeFilterOpen] = useState(true);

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
          sizeFilterOpen={sizeFilterOpen}
          onSizeFilterToggle={setSizeFilterOpen}

        />
        <ProductGrid
          products={products}
          total={total}
          loading={loading}
          error={error}
          sort={sort}
          setSort={setSort}
          onOpenMobileFilters={() => setMobileFiltersOpen(true)}
          navigate={navigate}
          wishlistStatus={wishlistStatus}
          activeFilters={activeFilters}
          sizeOptions={
            filterGroups.find((group) => group.key === "size")?.options || []
          }
          showSizeOptions={sizeFilterOpen}
          onToggleSize={toggleSizeFilter}
        />
      </div>
    </div>
  );
}

