import { useEffect, useState } from "react";

export default function useCanGoForward() {
  const [can, setCan] = useState(() => window.navigation.canGoForward);

  useEffect(() => {
    const update = () => setCan(window.navigation.canGoForward);

    window.navigation.addEventListener("currententrychange", update);

    return () =>
      window.navigation.removeEventListener("currententrychange", update);
  }, []);

  return can;
}
