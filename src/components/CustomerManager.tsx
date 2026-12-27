
import { useState } from 'react';
import type { Customer } from '../App';

interface CustomerManagerProps {
  customers: Customer[];
  onSave: (customer: Customer) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}

function CustomerManager({
  customers,
  onSave,
  onDelete,
  onBack,
}: CustomerManagerProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) {
      alert('Customer name is required.');
      return;
    }

    onSave({
      id: editingCustomerId || `CUS-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
    });

    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setEditingCustomerId(null);
  };

  const handleEdit = (customer: Customer) => {
    setEditingCustomerId(customer.id);
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email);
    setAddress(customer.address);
  };

  const handleCancelEdit = () => {
    setEditingCustomerId(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
  };

  return (
    <main className="main-content">
      <header className="topbar">
        <h1>Customer Management</h1>
        <button onClick={onBack}>Back to Dashboard</button>
      </header>

      <section className="welcome">
        <h2>{editingCustomerId ? 'Edit Customer' : 'Add Customer'}</h2>

        <form onSubmit={handleSubmit}>
          <label>Customer Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter customer name"
          />

          <label>Phone Number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter phone number"
          />

          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email address"
          />

          <label>Address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter customer address"
          />

          <button type="submit">
            {editingCustomerId ? 'Update Customer' : 'Save Customer'}
          </button>

          {editingCustomerId && (
            <button type="button" onClick={handleCancelEdit}>
              Cancel
            </button>
          )}
        </form>
      </section>

      <section className="recent-invoices">
        <h2>Customer List</h2>

        {customers.length === 0 ? (
          <p>No customers added yet.</p>
        ) : (
          customers.map((customer) => (
            <div key={customer.id}>
              <h3>{customer.name}</h3>
              <p>Phone: {customer.phone || '—'}</p>
              <p>Email: {customer.email || '—'}</p>
              <p>Address: {customer.address || '—'}</p>

              <button
                type="button"
                onClick={() => handleEdit(customer)}
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this customer?')) {
                    onDelete(customer.id);
                    if (editingCustomerId === customer.id) {
                      handleCancelEdit();
                    }
                  }
                }}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

export default CustomerManager;
