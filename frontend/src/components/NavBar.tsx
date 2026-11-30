import { NavLink } from 'react-router-dom';

import defaultProfile from '../assets/defaultprofile.png';

type NavBarProps = {
  isAuthenticated: boolean;
  onLogout: () => void;
};

function NavBar({ isAuthenticated, onLogout }: NavBarProps) {
  return (
    <nav>
      <NavLink to="/" aria-label="Inv-Manager home">
        <h1 className="logo btn">Inv-Manager</h1>
      </NavLink>

      <div className="profile">
        {isAuthenticated ? (
          <>
            <div className="icon-pill">
              <img src={defaultProfile} alt="Profile" />
            </div>

            <div className="view-btn">
              <NavLink to="/items/myInventory">
                <p className="btn">My Inventory</p>
              </NavLink>
              <NavLink to="/items/all">
                <p className="btn">All Inventories</p>
              </NavLink>
            </div>

            <button className="login-btn logout-btn" type="button" onClick={onLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="btn icon-pill">
              Log in
            </NavLink>
            <NavLink to="/items/all">
              <p className="btn">All Inventories</p>
            </NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;