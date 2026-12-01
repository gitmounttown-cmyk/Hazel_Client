
import type { ReactElement } from "react";
import { Toaster } from "react-hot-toast";
import { GoogleOAuthProvider } from "@react-oauth/google";

import AppRoutes from "./routes/AppRoutes";

const googleClientId: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function App(): ReactElement {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <AppRoutes />

      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 2000,
          style: {
            fontSize: "14px",
          },
        }}
      />
    </GoogleOAuthProvider>
  );
}

export default App;
