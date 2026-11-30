import { useCallback, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';

import './App.css';
import Items from './components/Items.tsx';
import Login from './components/Login.tsx';
import NavBar from './components/NavBar.tsx';

function App() {
  const [token, setToken] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLogout = useCallback(() => {
    setToken(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  return (
    <>
      <header>
        <NavBar
          isAuthenticated={token !== null}
          onLogout={handleLogout}
        />
      </header>

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <Navigate
                to={token ? '/items/myInventory' : '/login'}
                replace
              />
            }
          />

          <Route
            path="/login"
            element={
              token ? (
                <Navigate to="/items/myInventory" replace />
              ) : (
                <Login onAuthenticated={setToken} />
              )
            }
          />

          <Route
            path="/items/:option"
            element={
              <Items token={token} onUnauthorized={handleLogout} />
            }
          />

          <Route
            path="*"
            element={
              <Navigate
                to={token ? '/items/myInventory' : '/login'}
                replace
              />
            }
          />
        </Routes>
      </main>

      <footer>
        <h4>Support/Review the project:</h4>
        <a href="https://github.com/JAugustineFlory/Inv-Manager">Github</a>
      </footer>
    </>
  );
}

export default App;