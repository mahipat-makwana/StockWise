import { RouterProvider } from "react-router-dom";
import { router } from "./routes/router";
import RootProvider from "./providers/RootProvider";

function App() {
  return (
    <RootProvider>
      <RouterProvider router={router} />
    </RootProvider>
  );
}

export default App;