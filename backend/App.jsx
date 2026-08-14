import { Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import Header from "./components/Layout/Header";

function App() {
  return (
    <AuthProvider>
      <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <Header />
        <main className="flex-grow container mx-auto p-4 overflow-y-auto">
          <Outlet />
        </main>
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: 'dark:bg-gray-700 dark:text-white',
          }}
        />
      </div>
    </AuthProvider>
  );
}

export default App;