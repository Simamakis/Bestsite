import { useEffect, useState } from "react";

export function useIsMobile() {
  // Инициализируем синхронно, чтобы избежать мигания десктопной версии
  const [isMobile, setIsMobile] = useState(() => {
    // Проверяем при первой инициализации
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Проверяем сразу при монтировании
    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  return isMobile;
}

