import React, { useState, useEffect, useRef } from "react";
import "./Videos.css";
import { useNavigate } from "react-router-dom";
import { getVideos } from "../../Services/videoService";
import defaultImage from "../../../public/no-video.png";

// Shared video cache
let videosCache = null;
let videosCacheTime = 0;

const VIDEOS_CACHE_DURATION = 5 * 60 * 1000;

export const clearVideosCache = () => {
  videosCache = null;
  videosCacheTime = 0;
};

export default function ShopTheLookSection() {
  const [looks, setLooks] = useState(videosCache || []);
  const [loading, setLoading] = useState(
    !videosCache ||
    Date.now() - videosCacheTime >= VIDEOS_CACHE_DURATION
  );
  const [error, setError] = useState(null);
  const [videoErrors, setVideoErrors] = useState({});

  const [sectionVisible, setSectionVisible] = useState(false);

  const navigate = useNavigate();

  const sectionRef = useRef(null);
  const containerRef = useRef(null);

  // Fetch videos with cache
  useEffect(() => {
    let isMounted = true;

    async function fetchShopTheLooks() {
      if (
        videosCache &&
        Date.now() - videosCacheTime < VIDEOS_CACHE_DURATION
      ) {
        setLooks(videosCache);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await getVideos();

        if (!response?.data?.success) {
          throw new Error("Failed to fetch videos from server");
        }

        const result = response.data;

        if (Array.isArray(result.data)) {
          const baseUrl =
            import.meta.env.VITE_UPLOAD_URL ||
            "http://localhost:5004";

          const formattedData = result.data.map((item) => {
            const rawUrl = item.videoUrl || "";

            const videoSource = rawUrl.startsWith("http")
              ? rawUrl
              : `${baseUrl}${rawUrl}`;

            let cleanPrice = item.price;

            if (typeof item.price === "string") {
              cleanPrice =
                Number(item.price.replace(/[^0-9.-]+/g, "")) || 0;
            }

            return {
              _id: item._id,
              title: item.title,
              price: cleanPrice,
              videoUrl: videoSource,
              categoryId: item.categoryId || "",
            };
          });

          videosCache = formattedData;
          videosCacheTime = Date.now();

          if (isMounted) {
            setLooks(formattedData);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchShopTheLooks();

    return () => {
      isMounted = false;
    };
  }, []);

  // Detect when section approaches viewport
  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setSectionVisible(entry.isIntersecting);
      },
      {
        rootMargin: "300px 0px",
        threshold: 0,
      }
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  // Play videos only when the section is near the viewport
  useEffect(() => {
    const container = containerRef.current;

    if (!container || !sectionVisible) return;

    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;

          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      {
        root: container,
        rootMargin: "50px",
        threshold: 0.25,
      }
    );

    const videos = container.querySelectorAll("video");

    videos.forEach((video) => {
      videoObserver.observe(video);
    });

    return () => videoObserver.disconnect();
  }, [looks, sectionVisible]);

  const scrollSlide = (direction) => {
    if (containerRef.current) {
      const scrollAmount = direction === "left" ? -300 : 300;

      containerRef.current.scrollBy({
        left: scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section
      className="shop-the-look-section"
      ref={sectionRef}
    >
      <h2 className="section-title center">
        Watch. Love. Shop The Look.
      </h2>

      {loading && (
        <p className="center loading-text">
          Loading looks...
        </p>
      )}

      {error && (
        <p className="center error-text">
          Error: {error}
        </p>
      )}

      {!loading && !error && looks.length === 0 && (
        <p className="center error-text">
          No videos available.
        </p>
      )}

      {!loading && !error && looks.length > 0 && (
        <div className="carousel-wrapper">
          <button
            className="carousel-btn prev-btn"
            onClick={() => scrollSlide("left")}
          >
            &#10094;
          </button>

          <div
            className="looks-container"
            ref={containerRef}
          >
            {looks.map((item) => (
              <div
                key={item._id}
                className="look-card"
                onClick={() =>
                  navigate(`/shop?categoryId=${item.categoryId}`)
                }
                style={{ cursor: "pointer" }}
              >
                {videoErrors[item._id] ? (
                  <img
                    src={defaultImage}
                    alt={item.title}
                    className="look-video-bg"
                  />
                ) : (
                  <video
                    data-video-id={item._id}
                    src={sectionVisible ? item.videoUrl : undefined}
                    className="look-video-bg"
                    muted
                    loop
                    playsInline
                    preload="none"
                    onError={() => {
                      setVideoErrors((prev) => ({
                        ...prev,
                        [item._id]: true,
                      }));
                    }}
                  />
                )}

                <div className="look-info">
                  <h3 className="look-name">
                    {item.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>

          <button
            className="carousel-btn next-btn"
            onClick={() => scrollSlide("right")}
          >
            &#10095;
          </button>
        </div>
      )}
    </section>
  );
}
