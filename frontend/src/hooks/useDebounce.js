import { useState, useEffect } from "react";
// Fresher Note: Waits until the user stops typing (500ms) before returning the value,
// so we don't call the API on every key press.
export default function useDebounce(value, delay = 500) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t); // cleanup if user types again
  }, [value, delay]);
  return debounced;
}
