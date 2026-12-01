import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getHeroSlides, getImageUrl } from "../../Services/heroService";
import "./Hero.css";
import defaultImage from "../../assets/Heroslide/slide2.jpg"; // Import the default image

const Hero = () => {
  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const navigate = useNavigate();

  // Fetch slides in the background
  useEffect(() => {
    let isMounted = true;

    const fetchSlides = async () => {
      try {
        const response = await getHeroSlides();

        if (
          isMounted &&
          response.success &&
          Array.isArray(response.data) &&
          response.data.length > 0
        ) {
          setSlides(response.data);
          setCurrentIndex(0);
        }
      } catch (error) {
        console.error("Failed to fetch hero slides:", error);
      }
    };

    fetchSlides();

    return () => {
      isMounted = false;
    };
  }, []);

  // Automatic slide change
  useEffect(() => {
    if (slides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % slides.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [slides.length]);

  // Show default image immediately until API data arrives
  const displaySlides =
    slides.length > 0
      ? slides
      : [{ _id: "default-hero", image: defaultImage, tag: "" }];

  const currentSlide = slides[currentIndex] || slides[0];

  return (
    <section className="hero-section">
      <div className="hero-background-wrapper">
        {displaySlides.map((slide, index) => {
          const isDefault = slides.length === 0;

          const imageUrl = isDefault
            ? defaultImage
            : getImageUrl(slide.image);

          return (
            <img
              key={slide._id || index}
              src={imageUrl}
              alt="Hazel Nightwear Collection"
              className={`hero-bg-img ${
                index === currentIndex ? "active" : ""
              }`}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = defaultImage;
              }}
            />
          );
        })}
      </div>

      <div className="hero-container">
        <div className="hero-text-content">
          {currentSlide?.tag && (
            <span className="hero-tag">{currentSlide.tag}</span>
          )}

          <h1 className="hero-title1">
            Comfort That Feels Beautiful.
          </h1>

          <p className="hero-description">
            Soft, breathable nightwear designed for everyday comfort and
            effortless elegance.
          </p>

          <div className="hero-buttons">
            <button
              className="btn-shop"
              onClick={() => navigate("/shop")}
            >
              <span className="desktop-text">SHOP NIGHTWEAR</span>
              <span className="mobile-text">SHOP</span>
            </button>

            <button
              className="btn-explore"
              onClick={() => navigate("/shop")}
            >
              <span className="desktop-text">
                EXPLORE COLLECTIONS <span className="arrow-icon">→</span>
              </span>

              <span className="mobile-text">
                EXPLORE <span className="arrow-icon">→</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hero-dots">
          {slides.map((_, index) => (
            <span
              key={index}
              className={`dot ${
                index === currentIndex ? "active" : ""
              }`}
              onClick={() => setCurrentIndex(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default Hero;
