import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { NavLink, useParams } from 'react-router-dom';

import {
  ApiError,
  createItem,
  deleteItem,
  getAllItems,
  getMyItems,
  patchItem,
} from '../api';
import type { Item } from '../api';

type ItemsProps = {
  token: string | null;
  onUnauthorized: () => void;
};

function Items({ token, onUnauthorized }: ItemsProps) {
  const { option } = useParams();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (option !== 'all' && option !== 'myInventory') {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (option === 'myInventory' && !token) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    async function loadItems() {
      setLoading(true);
      setError(null);
      setItems([]);

      try {
        const fetchedItems =
          option === 'all'
            ? await getAllItems(controller.signal)
            : token
              ? await getMyItems(token, controller.signal)
              : [];

        setItems(fetchedItems);
      } catch (caught) {
        if (controller.signal.aborted) return;

        if (caught instanceof ApiError && caught.status === 401) {
          onUnauthorized();
          return;
        }

        setError(
          caught instanceof Error
            ? caught.message
            : 'An unexpected error occurred.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadItems();

    return () => controller.abort();
  }, [option, token, onUnauthorized]);

  function handleError(caught: unknown) {
    if (caught instanceof ApiError && caught.status === 401) {
      onUnauthorized();
      return;
    }

    setError(
      caught instanceof Error
        ? caught.message
        : 'An unexpected error occurred.',
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      setError('Quantity must be a whole number greater than or equal to zero.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const created = await createItem(token, {
        name: name.trim(),
        description: description.trim() || null,
        quantity: parsedQuantity,
      });

      setItems((current) => [...current, created]);
      setName('');
      setDescription('');
      setQuantity('1');
    } catch (caught) {
      handleError(caught);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuantityUpdate(
    event: FormEvent<HTMLFormElement>,
    itemId: number,
  ) {
    event.preventDefault();
    if (!token) return;

    const formData = new FormData(event.currentTarget);
    const rawQuantity = formData.get('quantity');

    if (typeof rawQuantity !== 'string' || rawQuantity.trim() === '') {
      setError('Enter a quantity before saving.');
      return;
    }

    const parsedQuantity = Number(rawQuantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
      setError('Quantity must be a whole number greater than or equal to zero.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const updated = await patchItem(token, itemId, {
        quantity: parsedQuantity,
      });

      setItems((current) =>
        current.map((item) => (item.id === itemId ? updated : item)),
      );
    } catch (caught) {
      handleError(caught);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(itemId: number) {
    if (!token) return;

    setSaving(true);
    setError(null);

    try {
      await deleteItem(token, itemId);
      setItems((current) => current.filter((item) => item.id !== itemId));
    } catch (caught) {
      handleError(caught);
    } finally {
      setSaving(false);
    }
  }

  if (option !== 'all' && option !== 'myInventory') {
    return (
      <div className="item-list">
        <h2>Inventory not found</h2>
        <hr />
      </div>
    );
  }

  if (option === 'myInventory' && !token) {
    return (
      <div className="item-list">
        <h2>My Inventory</h2>
        <hr />
        <p>
          Sign in to view your inventory. <NavLink to="/login">Log in</NavLink>
        </p>
      </div>
    );
  }

  const isMyInventory = option === 'myInventory';

  return (
    <div className="item-list">
      <h2>{isMyInventory ? 'My Inventory' : 'All Inventories'}</h2>
      <hr />

      {isMyInventory && (
        <form className="item-card" onSubmit={handleCreate}>
          <label>
            Item name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={200}
            />
          </label>

          <label>
            Description
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label>
            Quantity
            <input
              type="number"
              min="0"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
          </label>

          <button type="submit" disabled={saving}>
            Add item
          </button>
        </form>
      )}

      {loading && <p>Loading items...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && items.length === 0 && <p>No items found.</p>}

      {!loading &&
        items.map((item) => (
          <div className="item-card" key={item.id}>
            <p id="name">{item.name}</p>
            <p id="description">{item.description ?? 'No description'}</p>

            <div id="quantity">
              <p>Quantity:</p>
              {item.quantity}
            </div>

            {isMyInventory && (
              <>
                <form
                  id="edit-btn"
                  onSubmit={(event) =>
                    handleQuantityUpdate(event, item.id)
                  }
                >
                  <label>
                    New quantity
                    <input
                      name="quantity"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue={item.quantity}
                      required
                    />
                  </label>
                  <button type="submit" disabled={saving}>
                    Save
                  </button>
                </form>

                <button
                  id="delete-btn"
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDelete(item.id)}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        ))}
    </div>
  );
}

export default Items;