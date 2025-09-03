import { useState, useRef, useEffect } from "react";

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  'data-testid'?: string;
  placeholder?: string;
}

export default function LazyImage({ 
  src, 
  alt, 
  className = "", 
  'data-testid': testId,
  placeholder = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20version='1.1'%20width='300'%20height='533'%20viewBox='0%200%20300%20533'%3e%3cdefs%3e%3clinearGradient%20id='g'%3e%3cstop%20stop-color='%23f5f5f5'%20offset='20%25'/%3e%3cstop%20stop-color='%23e0e0e0'%20offset='50%25'/%3e%3cstop%20stop-color='%23f5f5f5'%20offset='70%25'/%3e%3c/linearGradient%3e%3c/defs%3e%3crect%20width='300'%20height='533'%20fill='url(%23g)'/%3e%3c/svg%3e"
}: LazyImageProps) {
  const [imageSrc, setImageSrc] = useState(placeholder);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { 
        threshold: 0.1,
        rootMargin: "50px" // Cargar imagen 50px antes de que sea visible
      }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isInView && !isLoaded) {
      const img = new Image();
      img.onload = () => {
        setImageSrc(src);
        setIsLoaded(true);
      };
      img.onerror = () => {
        // Fallback to a simple gradient if image fails to load
        setImageSrc("data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20version='1.1'%20width='300'%20height='533'%20viewBox='0%200%20300%20533'%3e%3cdefs%3e%3clinearGradient%20id='food'%20x1='0%25'%20y1='0%25'%20x2='100%25'%20y2='100%25'%3e%3cstop%20offset='0%25'%20style='stop-color:%23ff9a56'/%3e%3cstop%20offset='100%25'%20style='stop-color:%23fad0c4'/%3e%3c/linearGradient%3e%3c/defs%3e%3crect%20width='300'%20height='533'%20fill='url(%23food)'/%3e%3ctext%20x='50%25'%20y='50%25'%20text-anchor='middle'%20dy='.3em'%20fill='white'%20font-size='24'%3e🍽️%3c/text%3e%3c/svg%3e");
        setIsLoaded(true);
      };
      img.src = src;
    }
  }, [isInView, isLoaded, src]);

  return (
    <img
      ref={imgRef}
      src={imageSrc}
      alt={alt}
      className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-75'} ${className}`}
      data-testid={testId}
      loading="lazy"
    />
  );
}