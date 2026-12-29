
import { useState } from 'react';
import type { Customer, Invoice } from '../App';

interface InvoiceFormProps {
  onSave: (invoice: Invoice) => void;
  onCancel: () => void;
  initialInvoice?: Invoice;
  customers: Customer[];
}

function InvoiceForm({
  onSave,
  onCancel,
  initialInvoice,
  customers,
}: InvoiceFormProps) {
  const [customerId, setCustomerId] = useState(
    customers.find((c) => c.name === initialInvoice?.customer)?.id || ''
  );

  const [date, setDate] = useState(initialInvoice?.date || '');
  const [dueDate, setDueDate] = useState(initialInvoice?.dueDate || '');

  const [items, setItems] = useState(
    initialInvoice?.items?.length
      ? initialInvoice.items
      : [{ description: '', quantity: 1, price: 0 }]
  );

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, price: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (
    index: number,
    field: string,
    value: string | number
  ) => {
    setItems(
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!customerId || !date || !dueDate || total <= 0) {
      alert(
        'Please complete the invoice details and add an item with a price.'
      );
      return;
    }

    if (dueDate < date) {
      alert('Due date cannot be earlier than the invoice date.');
      return;
    }

    const selectedCustomer = customers.find(
      (c) => c.id === customerId
    );

    if (!selectedCustomer) {
      alert('Please select a valid customer.');
      return;
    }

    const payments = initialInvoice?.payments || [];

    const totalPaid = payments.reduce(
      (sum, payment) => sum + payment.amount,
      0
    );

    if (total < totalPaid) {
      alert(
        'Invoice total cannot be less than the payments already received.'
      );
      return;
    }

    onSave({
      id: initialInvoice?.id || `INV-${Date.now()}`,
      customer: selectedCustomer.name,
      date,
      dueDate,
      items,
      payments,
      amount: total,
      status:
        totalPaid >= total
          ? 'Paid'
          : totalPaid > 0
            ? 'Partially Paid'
            : 'Unpaid',
    });
  };

  return (
    <main className="main-content">
      <header className="topbar">
        <button type="button" onClick={onCancel}>
          ← Back to Dashboard
        </button>

        <h1>{initialInvoice ? 'Edit Invoice' : 'Create Invoice'}</h1>
      </header>

      <section className="welcome">
        <h2>Invoice Details</h2>

        <form onSubmit={handleSubmit}>
          <label>Customer Name</label>

          <select
            required
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
          >
            <option value="">Select a customer</option>

            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <label>Invoice Date</label>

          <input
            required
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label>Due Date</label>

          <input
            required
            type="date"
            min={date}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <h2>Products & Services</h2>

          {items.map((item, index) => (
            <div className="invoice-item" key={index}>
              <input
                required
                placeholder="Description"
                value={item.description}
                onChange={(e) =>
                  updateItem(index, 'description', e.target.value)
                }
              />

              <input
                type="number"
                min="1"
                required
                value={item.quantity}
                onChange={(e) =>
                  updateItem(
                    index,
                    'quantity',
                    Math.max(1, Number(e.target.value))
                  )
                }
              />

              <input
                type="number"
                min="0"
                required
                placeholder="Unit Price (ETB)"
                value={item.price}
                onChange={(e) =>
                  updateItem(
                    index,
                    'price',
                    Math.max(0, Number(e.target.value))
                  )
                }
              />

              <p>ETB {(item.quantity * item.price).toFixed(2)}</p>

              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
                className="remove-item-button"
              >
                Remove
              </button>
            </div>
          ))}

          <button type="button" onClick={addItem}>
            + Add Item
          </button>

          <h2>Total: ETB {total.toFixed(2)}</h2>

          <button type="submit">Save Invoice</button>
        </form>
      </section>
    </main>
  );
}

export default InvoiceForm;
