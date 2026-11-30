// Dependencies-----------------------------
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// File being tested
import NavBar from '../components/NavBar.tsx';

afterEach(cleanup);

// Helper Functions -------------------------
function renderNavBar(isAuthenticated = false, onLogout = vi.fn()) {
  return render(
    <MemoryRouter>
      <NavBar isAuthenticated={isAuthenticated} onLogout={onLogout} />
    </MemoryRouter>
  );
}


// Tests ---------------------------
describe('NavBar', () => {
  it('Shows Logo', () => {
    renderNavBar(true);

    expect(
      screen.getByRole('heading', { name: 'Inv-Manager' }), 
    ).toBeTruthy();
  });

  it('Nav content displays (Profile Image & Nav links)', () => {
    renderNavBar(true);

    expect(
      screen.getByRole('img', { name: 'Profile' }),
    ).toBeTruthy();

    expect(
      screen.getByRole('link', {name: 'My Inventory' }),
    ).toBeTruthy();

    const globalItemsLink = screen.getByRole('link', {
      name: 'All Inventories',
    });
    expect(globalItemsLink.getAttribute('href')).toBe('/items/all');
  });

  it('calls the logout handler', () => {
    const onLogout = vi.fn();
    renderNavBar(true, onLogout);

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});

describe('Not Signed in NavBar', () => {
  it('If not logged in, Display log in', () => {
    renderNavBar();

    expect(
      screen.getByRole('link', { name: 'Log in' }),
    ).toBeTruthy();
  });
});