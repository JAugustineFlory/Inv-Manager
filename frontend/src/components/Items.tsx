import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

type Item = {
  id: number;
  name: string;
  description: string | null;
  quantity: number;
};


function Items() {
  const { option } = useParams();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (option !== 'all') {
      setItems([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadItems() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/api/items`, {
            signal: controller.signal, 
        });

        if (!response.ok) {
          throw new Error(`Could not load items (${response.status})`);
        }

        const fetchedItems: Item[] = await response.json();
        setItems(fetchedItems);
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error ? error.message : 'An unexpected error occurred.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadItems();

    return () => controller.abort();
  }, [option]);

  if (option === 'myInventory') {
    return (
      <div className="item-list">
        <h2>My Inventory</h2>
        <hr />
        <p>Sign in to view your inventory. This Route will be added with authentication</p>
      </div>
    );
  }

  if (option !== 'all') {
    return (
      <div className="item-list">
        <h2>Inventory not found</h2>
        <hr />
      </div>
    );
  }

  return (
    <div className="item-list">
      <h2>All Inventories</h2>
      <hr />

      {loading && <p>Loading items...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && items.length === 0 && <p>No items found.</p>}

      {!loading &&
      !error &&
      items.map((item) => (
        <div className="item-card" key={item.id}>
          <p id="name">{item.name}</p>
          <p id="description">{item.description}</p>
          <div id="quantity">
            <p>Quantity:</p>
            {item.quantity}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Items;