import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "sonner";
import { AuthProvider } from "./components/auth/AuthProvider";

export default function App() {
  return (
    <AuthProvider>
      <div className="size-full font-sans">
        <RouterProvider router={router} />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: "'Public Sans', sans-serif",
            },
          }}
        />
      </div>
    </AuthProvider>
  );
}
