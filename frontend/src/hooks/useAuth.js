import { useSelector } from "react-redux";

// Fresher Note: Any page can use this hook to read the signed-in shop user.
export default function useAuth() {
  return useSelector((state) => state.auth);
}
