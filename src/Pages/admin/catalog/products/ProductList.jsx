import { useEffect, useState, useCallback } from "react";
import { getAdminProductList, deleteProduct } from "../../../../services/productService";
import ProductForm from "./ProductForm";
import "./productList.css";
import { useMemo } from "react";
import { useAdminSearch } from "../../../../context/AdminSearchContext";
import defaultImage from "../../../../../public/defaultimage.png"; // Import the default image
import { clearShopProductCache } from "../../../Shop/Shop";

const getImageUrl = (imagePath) => {
  if (!imagePath) return "";

  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  const baseUrl = import.meta.env.VITE_UPLOAD_URL || import.meta.env.VITE_API_URL || "http://localhost:5004";

  let cleanPath = imagePath;
  if (cleanPath.includes("uploads")) {
    cleanPath = "/uploads/" + cleanPath.split("uploads").pop().replace(/\\/g, "/").replace(/^\//, "");
  } else if (!cleanPath.startsWith("/")) {
    cleanPath = `/${cleanPath}`;
  }

  const normalizedBase = baseUrl.replace(/\/+$/, "");
  return `${normalizedBase}${cleanPath}`;
};

const PAGE_SIZE = 10; 

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingProductId, setDeletingProductId] = useState(null);
  // const [searchTerm, setSearchTerm] = useState("");
  // const [debouncedSearch, setDebouncedSearch] = useState("");
  
  const [page, setPage] = useState(1);
  // const [totalPages, setTotalPages] = useState(1);
  const { searchQuery, setSearchQuery } = useAdminSearch();

//   useEffect(() => {
//   setPage(1);
// }, [searchQuery, statusFilter, searchTerm]);

// const filteredProducts = useMemo(() => {
//   const query = searchQuery.trim().toLowerCase();
// // console.log("Filtering products with query:", query);
//   if (!query) return products;

//   return products.filter((product) => {
//     const name = product.name || product.productName || "";

//     const brand =
//       typeof product.brand === "object"
//         ? product.brand?.name || ""
//         : product.brand || "";

//     const colors = (product.variants || [])
//       .map((variant) => variant.color || "")
//       .join(" ");

//     return [name, brand, colors].some((value) =>
//       value.toLowerCase().includes(query)
//     );
//   });
// }, [products, searchQuery]);

const filteredProducts = useMemo(() => {
  const query = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    const name = String(
      product.name || product.productName || ""
    );

    const brand = String(product.brandId?.name || "");

    const colors = (product.variants || [])
      .map((variant) => variant.color || "")
      .join(" ");

    const matchesSearch =
      !query ||
      [name, brand, colors].some((value) =>
        value.toLowerCase().includes(query)
      );

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && product.isActive === true) ||
      (statusFilter === "inactive" && product.isActive === false);

    return matchesSearch && matchesStatus;
  });
}, [products, searchQuery, statusFilter]);

const totalPages = Math.max(
  1,
  Math.ceil(filteredProducts.length / PAGE_SIZE)
);

const paginatedProducts = useMemo(() => {
  const startIndex = (page - 1) * PAGE_SIZE;

  return filteredProducts.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );
}, [filteredProducts, page]);

useEffect(() => {
  setPage(1);
}, [searchQuery, statusFilter]);


  // useEffect(() => {
  //   let ignore = false;

  //   const fetchProducts = async () => {
  //     try {
  //       setLoading(true);
  //       setError(null);

  //       const params = {
  //         page: page,
  //         limit: PAGE_SIZE,
  //         search: searchQuery.trim(),
  //       };

  //       const res = await getProducts(params);

  //       const list = res?.data?.data;
  //       const totalPagesCount = res?.data?.pages || 1;
  //       // filter active product only
  //       const activeProducts = Array.isArray(list) ? list.filter((p) => p.isActive) : [];
  //       if (!ignore) {
  //         setProducts(activeProducts);
  //         setTotalPages(totalPagesCount);
  //       }
  //     } catch (err) {
  //       if (!ignore) {
  //         setError(
  //           err?.response?.data?.message ||
  //             err?.message ||
  //             "Failed to load products"
  //         );
  //         setProducts([]);
  //       }
  //     } finally {
  //       if (!ignore) {
  //         setLoading(false);
  //       }
  //     }
  //   };

  //   fetchProducts();

  //   return () => {
  //     ignore = true;
  //   };
  // }, [page, refreshKey]);

//   useEffect(() => {
//   let ignore = false;

//   const fetchProducts = async () => {
//     try {
//       setLoading(true);
//       setError(null);

//       const params = {
//         page,
//         limit: PAGE_SIZE,
//         search: searchQuery.trim(),
//       };

//       const res = await getProducts(params);

//       const list = res?.data?.data;
//       const totalPagesCount = res?.data?.pages || 1;

//       // const activeProducts = Array.isArray(list)
//       //   ? list.filter((p) => p.isActive)
//       //   : [];
//         const activeProducts = Array.isArray(list)
//         ? list.filter((p) => p.isActive || p.isActive === false)
//         : [];

//       if (!ignore) {
//         setProducts(activeProducts);
//         setTotalPages(totalPagesCount);
//       }
//     } catch (err) {
//       if (!ignore) {
//         setError(
//           err?.response?.data?.message ||
//             err?.message ||
//             "Failed to load products"
//         );
//         setProducts([]);
//       }
//     } finally {
//       if (!ignore) {
//         setLoading(false);
//       }
//     }
//   };

//   fetchProducts();

//   return () => {
//     ignore = true;
//   };
// }, [page, refreshKey, searchQuery]);

useEffect(() => {
  let ignore = false;

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await getAdminProductList();

      const list = res?.data?.data;

      if (!Array.isArray(list)) {
        throw new Error("Invalid product response");
      }

      if (!ignore) {
        setProducts(list);

        if (res?.data?.total > list.length) {
          setError(
            "Product limit reached. Please use server-side pagination."
          );
        }
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load products"
        );
        setProducts([]);
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  };

  fetchProducts();

  return () => {
    ignore = true;
  };
}, [refreshKey]);
  
  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleDelete = async (id) => {
  if (!window.confirm("Are you sure you want to delete this product permanently?")) {
    return;
  }

  try {
    setDeletingProductId(id);

    await deleteProduct(id);

    // Remove deleted product immediately from local state
    setProducts((prev) => prev.filter((product) => product._id !== id));

    clearShopProductCache();

  } catch (err) {
    alert(err?.response?.data?.message || "Failed to delete product");
  } finally {
    setDeletingProductId(null);
  }
};

  const handleEdit = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const getThumbnail = (product) => {
    for (const variant of product.variants || []) {
      if(variant.thumbnailId) {
        const media = variant.media?.find((m) => m._id === variant.thumbnailId);
        if (media?.imageURL) {
          return media.imageURL;
        }
      }
      const media =
        variant.media?.find((m) => m.type === "image") ||
        variant.media?.[0];
      if (media?.imageURL) {
        return media.imageURL;
      }
    }
    return null;
  };

  const getColorList = (product) => {
    return (
      (product.variants || [])
        .map((v) => v.color)
        .filter(Boolean)
        .join(", ") || "—"
    );
  };

  return (
    <div className="prod-page">
      <div className="prod-page-header">
        <h2>Products</h2>
        <button className="prod-add-btn" onClick={handleAddNew}>
          + Add Product
        </button>
      </div>

      {showForm && (
        <ProductForm
          product={editingProduct}
          onClose={() => {
            setShowForm(false);
            setEditingProduct(null);
          }}
          onSuccess={() => {
            setShowForm(false);
            setEditingProduct(null);
            clearShopProductCache();
            refresh();
          }}
        />
      )}

      {error && <div className="prod-error">Error: {error}</div>}

      <div className="prod-table-card">
        <div className="product-list-container">
          <div className="prod-filter-bar">
            <div className="prod-search-box">
              <span className="prod-search-icon">⌕</span>
              <input
                type="text"
                placeholder="Search products, brands, colors..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="prod-status-filters">
              {[
                { label: "All Products", value: "all" },
                { label: "Active", value: "active" },
                { label: "Inactive", value: "inactive" },
              ].map((filter) => (
                <button
                  key={filter.value}
                  className={`prod-filter-btn ${statusFilter === filter.value ? "selected" : ""
                    }`}
                  onClick={() => setStatusFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {loading ? (
          <p className="prod-loading">Loading...</p>
        ) : (
          <>
              <div className="prod-table-scroll">
                <table className="prod-table">
                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th>Product</th>
                      <th>Brand</th>
                      <th>Colors</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="prod-empty">
                          No products found.
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((product, index) => {
                        const thumbnail = getThumbnail(product);
                        const absoluteIndex = (page - 1) * PAGE_SIZE + index + 1;

                        return (
                          <tr key={product._id}>
                            <td className="prod-sno">{absoluteIndex}</td>

                            <td>
                              <div className="prod-name-cell">
                                {thumbnail ? (
                                  <img
                                    src={getImageUrl(thumbnail)}
                                    alt={product.name}
                                    className="prod-thumb"
                                    onError={(e) => {
                                      e.target.src = defaultImage; // Fallback image
                                    }}
                                  />
                                ) : (
                                  <div className="prod-thumb prod-thumb-placeholder">
                                    {product.name?.charAt(0)?.toUpperCase() || "?"}
                                  </div>
                                )}
                                <span className="prod-name-text">
                                  {product.name}
                                </span>
                              </div>
                            </td>

                            <td className="prod-meta">
                              {product.brandId?.name || "—"}
                            </td>

                            <td className="prod-meta">{getColorList(product)}</td>

                            {/* <td>
                          <span
                            className={`prod-status-badge ${
                              product.isActive ? "active" : "inactive"
                            }`}
                          >
                            {product.isActive ? "Active" : "Inactive"}
                          </span>
                        </td> */}
                            <td>
                              <span
                                className={`prod-status-badge ${product.isActive ? "active" : "inactive"
                                  }`}
                              >
                                <span className="prod-status-dot"></span>
                                {product.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td>
                              <div className="prod-actions">
                                <button
                                  className="prod-icon-btn edit"
                                  onClick={() => handleEdit(product)}
                                >
                                  Edit
                                </button>
                                <button
                                  className="prod-icon-btn delete"
                                  onClick={() => handleDelete(product._id)}
                                  disabled={deletingProductId === product._id}
                                >
                                   {deletingProductId === product._id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="your-existing-pagination">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "16px",
                    marginTop: "24px",
                    marginBottom: "10px",
                    paddingBottom: "10px",
                  }}
                >
                  <button
                    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    disabled={page === 1}
                    style={{
                      padding: "8px 16px",
                      backgroundColor: page === 1 ? "#f0f0f0" : "#edc484",
                      color: page === 1 ? "#aaa" : "#5a1827",
                      border: "none",
                      borderRadius: "6px",
                      cursor: page === 1 ? "not-allowed" : "pointer",
                      fontWeight: "700",
                      fontSize: "13px",
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: "14px", fontWeight: "700", color: "#5a1827" }}>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={page >= totalPages}
                    style={{
                      padding: "8px 16px",
                      backgroundColor: page >= totalPages ? "#f0f0f0" : "#edc484",
                      color: page >= totalPages ? "#aaa" : "#5a1827",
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
              </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ProductList;